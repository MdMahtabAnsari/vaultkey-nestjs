import { createAccessControl } from 'better-auth/plugins/access';
import { defaultStatements, adminAc } from 'better-auth/plugins/admin/access';

const statement = {
  ...defaultStatements,
  vault: ['create', 'update', 'read', 'delete'],
};

export const ac = createAccessControl(statement);

export const admin = ac.newRole({
  ...adminAc.statements,
  vault: ['create', 'update', 'read', 'delete'],
});

export const employee = ac.newRole({
  vault: ['read'],
});
