import { ADMIN_ROLES } from './admin-roles';
import { effectiveRole } from './effective-role';

describe('effectiveRole', () => {
  it('keeps the two current roles as they are', () => {
    for (const role of ADMIN_ROLES) expect(effectiveRole(role)).toBe(role);
  });

  it.each(['MANAGER', 'COMPLIANCE_OFFICER'])('lets a stored %s act as an editor', (stored) => {
    expect(effectiveRole(stored)).toBe('EDITOR');
  });

  it.each(['AUDITOR', 'REGIONAL_OFFICER', 'super_admin', 'constructor', '', null, undefined])(
    'gives no access to a stored role of %p',
    (stored) => {
      expect(effectiveRole(stored)).toBeNull();
    },
  );
});
