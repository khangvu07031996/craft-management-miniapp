export const STEEL_WORKSHOP_DEPARTMENT = 'Xưởng sắt';

export function isSteelWorkshopDepartment(department?: string | null): boolean {
  return String(department || '').trim() === STEEL_WORKSHOP_DEPARTMENT;
}
