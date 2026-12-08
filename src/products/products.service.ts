import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './entities/product.entity.js';
import { CreateProductDto } from './dto/product.dto.js';
import { UpdateProductDto } from './dto/product.dto.js';
import { Category } from '../categories/entities/category.entity.js';
import { Supplier } from '../suppliers/entities/supplier.entity.js';
import { StockMovementItem } from '../stock-movement-items/entities/stock-movement-item.entity.js';
import { CaslAbilityFactory } from '../casl/casl-ability.factory.js';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(Supplier)
    private readonly supplierRepository: Repository<Supplier>,
    @InjectRepository(StockMovementItem)
    private readonly stockMovementItemRepository: Repository<StockMovementItem>,
    private readonly caslAbilityFactory: CaslAbilityFactory,
  ) {}

  async create(createProductDto: CreateProductDto, userId: string): Promise<Product> {
    // Cek duplikat nama produk
    const existingByName = await this.productRepository.findOne({
      where: { name: createProductDto.name },
    });
    if (existingByName) {
      throw new BadRequestException(
        `Maaf, barang "${createProductDto.name}" tidak bisa ditambahkan lagi karena sudah ada`,
      );
    }

    // Cek duplikat SKU
    const existingBySku = await this.productRepository.findOne({
      where: { sku: createProductDto.sku },
    });
    if (existingBySku) {
      throw new BadRequestException(
        `Maaf, SKU "${createProductDto.sku}" sudah digunakan oleh barang lain`,
      );
    }

    if (createProductDto.categoryId) {
      const category = await this.categoryRepository.findOne({
        where: { id: createProductDto.categoryId },
      });
      if (!category) {
        throw new BadRequestException(`Category dengan ID ${createProductDto.categoryId} tidak ditemukan atau tidak ada`);
      }
    }

    // Validate supplierId if provided
    if (createProductDto.supplierId) {
      const supplier = await this.supplierRepository.findOne({
        where: { id: createProductDto.supplierId },
      });
      if (!supplier) {
        throw new BadRequestException(`Supplier dengan ID ${createProductDto.supplierId} tidak ditemukan`);
      }
    }

    const product = this.productRepository.create({
      ...createProductDto,
      authorId: userId,
    });
    return this.productRepository.save(product);
  }

  async findAll(): Promise<Product[]> {
    return this.productRepository.find({
      relations: { category: true, supplier: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: { category: true, supplier: true },
    });
    if (!product) {
      throw new NotFoundException(`Product dengan ID ${id} tidak ditemukan`);
    }
    return product;
  }

  async update(id: string, updateProductDto: UpdateProductDto, userId: string): Promise<Product> {
    const product = await this.findOne(id);

    const ability = await this.caslAbilityFactory.createForUser(userId);
    if (!ability.can('update', product)) {
      throw new ForbiddenException('Anda hanya boleh mengedit produk milik sendiri');
    }

    // Cek duplikat nama (kecuali produk sendiri)
    if (updateProductDto.name && updateProductDto.name !== product.name) {
      const existingByName = await this.productRepository.findOne({
        where: { name: updateProductDto.name },
      });
      if (existingByName) {
        throw new BadRequestException(
          `Maaf, barang "${updateProductDto.name}" tidak bisa digunakan karena sudah ada`,
        );
      }
    }

    // Cek duplikat SKU (kecuali produk sendiri)
    if (updateProductDto.sku && updateProductDto.sku !== product.sku) {
      const existingBySku = await this.productRepository.findOne({
        where: { sku: updateProductDto.sku },
      });
      if (existingBySku) {
        throw new BadRequestException(
          `Maaf, SKU "${updateProductDto.sku}" sudah digunakan oleh barang lain`,
        );
      }
    }

    // Validate categoryId if provided
    if (updateProductDto.categoryId) {
      const category = await this.categoryRepository.findOne({
        where: { id: updateProductDto.categoryId },
      });
      if (!category) {
        throw new BadRequestException(`Category dengan ID ${updateProductDto.categoryId} tidak ditemukan`);
      }
    }

    // Validate supplierId if provided
    if (updateProductDto.supplierId) {
      const supplier = await this.supplierRepository.findOne({
        where: { id: updateProductDto.supplierId },
      });
      if (!supplier) {
        throw new BadRequestException(`Supplier dengan ID ${updateProductDto.supplierId} tidak ditemukan`);
      }
    }

    Object.assign(product, updateProductDto);
    return this.productRepository.save(product);
  }

  async remove(id: string, userId: string): Promise<void> {
    const product = await this.findOne(id);

    const ability = await this.caslAbilityFactory.createForUser(userId);
    if (!ability.can('delete', product)) {
      throw new ForbiddenException('Anda hanya boleh menghapus produk milik sendiri');
    }

    // Cek apakah produk memiliki stock movement items
    const stockMovementItems = await this.stockMovementItemRepository.findOne({
      where: { productId: id },
    });
    if (stockMovementItems) {
      throw new BadRequestException(
        `Maaf, produk "${product.name}" tidak bisa dihapus karena sudah memiliki riwayat transaksi stok`,
      );
    }

    await this.productRepository.remove(product);
  }
}