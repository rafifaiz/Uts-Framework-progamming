import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { ProductsService } from './products.service.js';
import { CreateProductDto } from './dto/product.dto.js';
import { UpdateProductDto } from './dto/product.dto.js';
import { Product } from './entities/product.entity.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';

@ApiTags('Products')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  @RequirePermissions({ action: 'create', subject: 'Product' })
  @ApiOperation({ summary: 'Buat produk baru' })
  @ApiResponse({ status: 201, description: 'Produk berhasil dibuat', type: Product })
  @ApiResponse({ status: 400, description: 'Validasi gagal' })
  @ApiResponse({ status: 403, description: 'Tidak memiliki permission' })
  @ApiResponse({ status: 409, description: 'SKU sudah ada' })
  async create(
    @Body() createProductDto: CreateProductDto,
    @Request() req: { user: { id: string } },
  ): Promise<Product> {
    return this.productsService.create(createProductDto, req.user.id);
  }

  @Get()
  @RequirePermissions({ action: 'read', subject: 'Product' })
  @ApiOperation({ summary: 'Ambil semua produk' })
  @ApiResponse({ status: 200, description: 'Daftar produk', type: [Product] })
  @ApiResponse({ status: 403, description: 'Tidak memiliki permission' })
  async findAll(): Promise<Product[]> {
    return this.productsService.findAll();
  }

  @Get(':id')
  @RequirePermissions({ action: 'read', subject: 'Product' })
  @ApiOperation({ summary: 'Ambil produk by ID' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Detail produk', type: Product })
  @ApiResponse({ status: 403, description: 'Tidak memiliki permission' })
  @ApiResponse({ status: 404, description: 'Produk tidak ditemukan' })
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Product> {
    return this.productsService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions({ action: 'update', subject: 'Product' })
  @ApiOperation({ summary: 'Update produk' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Produk berhasil diupdate', type: Product })
  @ApiResponse({ status: 400, description: 'Validasi gagal' })
  @ApiResponse({ status: 403, description: 'Tidak memiliki permission' })
  @ApiResponse({ status: 404, description: 'Produk tidak ditemukan' })
  @ApiResponse({ status: 409, description: 'SKU sudah ada' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateProductDto: UpdateProductDto,
    @Request() req: { user: { id: string } },
  ): Promise<Product> {
    return this.productsService.update(id, updateProductDto, req.user.id);
  }

  @Delete(':id')
  @RequirePermissions({ action: 'delete', subject: 'Product' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Hapus produk' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Produk berhasil dihapus' })
  @ApiResponse({ status: 403, description: 'Tidak memiliki permission' })
  @ApiResponse({ status: 404, description: 'Produk tidak ditemukan' })
  @ApiResponse({ status: 409, description: 'Produk memiliki transaksi stok terkait' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: { user: { id: string } },
  ): Promise<void> {
    return this.productsService.remove(id, req.user.id);
  }
}