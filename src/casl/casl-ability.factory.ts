import { Injectable } from '@nestjs/common';
import {
  AbilityBuilder,
  createMongoAbility,
  MongoAbility,
} from '@casl/ability';
import { UsersService } from '../users/users.service.js';
import { Product } from '../products/entities/product.entity.js';

export type AppAbility = MongoAbility<[string, string] | [string, Product]>;

@Injectable()
export class CaslAbilityFactory {
  constructor(private readonly usersService: UsersService) {}

  async createForUser(userId: string): Promise<AppAbility> {
    const user = await this.usersService.findUserPermissions(userId);

    const { can, cannot, build } = new AbilityBuilder<AppAbility>(createMongoAbility);

    const permissions =
      user?.userRoles?.flatMap((userRole) =>
        userRole.role.rolePermissions.map((rp) => rp.permission),
      ) ?? [];

    for (const permission of permissions) {
      const conditions = permission.conditions;
      if (permission.inverted) {
        if (conditions) {
          cannot(
            permission.action,
            permission.subject,
            this.resolveConditions(conditions, userId),
          );
        } else {
          cannot(permission.action, permission.subject);
        }
        continue;
      }
      if (conditions) {
        can(
          permission.action,
          permission.subject,
          this.resolveConditions(conditions, userId),
        );
      } else {
        can(permission.action, permission.subject);
      }
    }
    return build();
  }

  private resolveConditions(
    conditions: Record<string, any>,
    userId: string,
  ) {
    return Object.fromEntries(
      Object.entries(conditions).map(([key, value]) => [
        key,
        value === '$user.id' ? userId : value,
      ]),
    );
  }
}