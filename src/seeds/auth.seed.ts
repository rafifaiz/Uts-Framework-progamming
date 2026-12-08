import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as argon2 from 'argon2';
import { User } from '../users/entities/user.entity.js';
import { Role } from '../roles/entities/role.entity.js';
import { UserRole } from '../roles/entities/user-role.entity.js';
import { Permission } from '../permissions/entities/permission.entity.js';
import { RolePermission } from '../permissions/entities/role-permission.entity.js';

@Injectable()
export class AuthSeedService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(UserRole)
    private readonly userRoleRepository: Repository<UserRole>,
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
    @InjectRepository(RolePermission)
    private readonly rolePermissionRepository: Repository<RolePermission>,
  ) {}

  async seed() {
    console.log('🌱 Seeding auth data...');

    // 1. Create permissions
    const permissionsData = [
      // Product permissions
      { action: 'create', subject: 'Product', description: 'Membuat produk' },
      { action: 'read', subject: 'Product', description: 'Melihat produk' },
      { action: 'update', subject: 'Product', description: 'Memperbarui produk', conditions: { authorId: '$user.id' } },
      { action: 'delete', subject: 'Product', description: 'Menghapus produk', conditions: { authorId: '$user.id' } },
      // Category permissions
      { action: 'create', subject: 'Category', description: 'Membuat kategori' },
      { action: 'read', subject: 'Category', description: 'Melihat kategori' },
      { action: 'update', subject: 'Category', description: 'Memperbarui kategori' },
      { action: 'delete', subject: 'Category', description: 'Menghapus kategori' },
      // Supplier permissions
      { action: 'create', subject: 'Supplier', description: 'Membuat supplier' },
      { action: 'read', subject: 'Supplier', description: 'Melihat supplier' },
      { action: 'update', subject: 'Supplier', description: 'Memperbarui supplier' },
      { action: 'delete', subject: 'Supplier', description: 'Menghapus supplier' },
      // Warehouse permissions
      { action: 'create', subject: 'Warehouse', description: 'Membuat gudang' },
      { action: 'read', subject: 'Warehouse', description: 'Melihat gudang' },
      { action: 'update', subject: 'Warehouse', description: 'Memperbarui gudang' },
      { action: 'delete', subject: 'Warehouse', description: 'Menghapus gudang' },
      // Stock Movement permissions
      { action: 'create', subject: 'StockMovement', description: 'Membuat transaksi stok' },
      { action: 'read', subject: 'StockMovement', description: 'Melihat transaksi stok' },
      { action: 'update', subject: 'StockMovement', description: 'Memperbarui transaksi stok' },
      { action: 'delete', subject: 'StockMovement', description: 'Menghapus transaksi stok' },
      // User management permissions
      { action: 'create', subject: 'User', description: 'Membuat user' },
      { action: 'read', subject: 'User', description: 'Melihat user' },
      { action: 'update', subject: 'User', description: 'Memperbarui user' },
      { action: 'delete', subject: 'User', description: 'Menghapus user' },
      // Role permissions
      { action: 'create', subject: 'Role', description: 'Membuat role' },
      { action: 'read', subject: 'Role', description: 'Melihat role' },
      { action: 'update', subject: 'Role', description: 'Memperbarui role' },
      { action: 'delete', subject: 'Role', description: 'Menghapus role' },
      // Permission permissions
      { action: 'create', subject: 'Permission', description: 'Membuat permission' },
      { action: 'read', subject: 'Permission', description: 'Melihat permission' },
      { action: 'update', subject: 'Permission', description: 'Memperbarui permission' },
      { action: 'delete', subject: 'Permission', description: 'Menghapus permission' },
      // Stock Movement Item permissions
      { action: 'create', subject: 'StockMovementItem', description: 'Membuat item transaksi stok' },
      { action: 'read', subject: 'StockMovementItem', description: 'Melihat item transaksi stok' },
      { action: 'update', subject: 'StockMovementItem', description: 'Memperbarui item transaksi stok' },
      { action: 'delete', subject: 'StockMovementItem', description: 'Menghapus item transaksi stok' },
    ];

    const permissions = [];
    for (const permData of permissionsData) {
      let permission = await this.permissionRepository.findOne({
        where: { action: permData.action, subject: permData.subject },
      });
      if (!permission) {
        permission = this.permissionRepository.create(permData);
        await this.permissionRepository.save(permission);
      }
      permissions.push(permission);
    }
    console.log(`✅ ${permissions.length} permissions created/found`);

    // 2. Create roles
    const rolesData = [
      { name: 'admin', description: 'Administrator dengan akses penuh' },
      { name: 'manager', description: 'Manajer gudang/inventory' },
      { name: 'staff', description: 'Staff gudang/operator' },
      { name: 'viewer', description: 'Hanya bisa melihat data (read-only)' },
    ];

    const roles = [];
    for (const roleData of rolesData) {
      let role = await this.roleRepository.findOne({ where: { name: roleData.name } });
      if (!role) {
        role = this.roleRepository.create(roleData);
        await this.roleRepository.save(role);
      }
      roles.push(role);
    }
    console.log(`✅ ${roles.length} roles created/found`);

    // 3. Assign permissions to roles
    const rolePermissionMap: Record<string, string[]> = {
      admin: permissions.map((p) => `${p.action}:${p.subject}`), // all permissions
      manager: [
        'create:Product',
        'read:Product',
        'update:Product',
        'delete:Product',
        'read:Category',
        'create:Supplier',
        'read:Supplier',
        'update:Supplier',
        'create:Warehouse',
        'read:Warehouse',
        'update:Warehouse',
        'create:StockMovement',
        'read:StockMovement',
        'update:StockMovement',
        'create:StockMovementItem',
        'read:StockMovementItem',
        'read:User',
        'read:Role',
        'read:Permission',
      ],
      staff: [
        'read:Product',
        'read:Category',
        'read:Supplier',
        'read:Warehouse',
        'create:StockMovement',
        'read:StockMovement',
        'create:StockMovementItem',
        'read:StockMovementItem',
      ],
      viewer: [
        'read:Product',
        'read:Category',
        'read:Supplier',
        'read:Warehouse',
        'read:StockMovement',
        'read:StockMovementItem',
      ],
    };

    for (const [roleName, permKeys] of Object.entries(rolePermissionMap)) {
      const role = roles.find((r) => r.name === roleName);
      if (!role) continue;

      for (const permKey of permKeys) {
        const [action, subject] = permKey.split(':');
        const permission = permissions.find((p) => p.action === action && p.subject === subject);
        if (!permission) continue;

        const existing = await this.rolePermissionRepository.findOne({
          where: { roleId: role.id, permissionId: permission.id },
        });
        if (!existing) {
          const relation = this.rolePermissionRepository.create({
            roleId: role.id,
            permissionId: permission.id,
          });
          await this.rolePermissionRepository.save(relation);
        }
      }
    }
    console.log('✅ Role permissions assigned');

    // 4. Create admin user
    let admin = await this.userRepository.findOne({ where: { email: 'admin@example.com' } });
    if (!admin) {
      const passwordHash = await argon2.hash('admin123456', {
        type: argon2.argon2id,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1,
      });
      admin = this.userRepository.create({
        name: 'Administrator',
        email: 'admin@example.com',
        password: passwordHash,
        isActive: true,
      });
      await this.userRepository.save(admin);
      console.log('✅ Admin user created (admin@example.com / admin123456)');
    }

    // 5. Assign admin role to admin user
    const adminRole = roles.find((r) => r.name === 'admin');
    if (adminRole) {
      const existingUserRole = await this.userRoleRepository.findOne({
        where: { userId: admin.id, roleId: adminRole.id },
      });
      if (!existingUserRole) {
        const userRole = this.userRoleRepository.create({
          userId: admin.id,
          roleId: adminRole.id,
        });
        await this.userRoleRepository.save(userRole);
        console.log('✅ Admin role assigned to admin user');
      }
    }

    console.log('🎉 Auth seeding completed!');
  }
}