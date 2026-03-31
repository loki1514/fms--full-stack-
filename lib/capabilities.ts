import { UserRole } from '@/types';

// Feature capabilities by role
export const CAPABILITY_MATRIX: Record<UserRole, string[]> = {
  // Organization Admin - full access
  org_admin: [
    'dashboard.view',
    'dashboard.org',
    'tickets.view',
    'tickets.create',
    'tickets.edit',
    'tickets.assign',
    'tickets.delete',
    'vms.view',
    'vms.manage',
    'utilities.view',
    'utilities.manage',
    'inventory.view',
    'inventory.manage',
    'staff.view',
    'staff.manage',
    'vendors.view',
    'vendors.manage',
    'reports.view',
    'reports.export',
    'settings.view',
    'settings.manage',
    'notifications.view',
    'profile.view',
    'profile.edit',
  ],
  
  // Property Admin - property-level access
  property_admin: [
    'dashboard.view',
    'dashboard.property',
    'tickets.view',
    'tickets.create',
    'tickets.edit',
    'tickets.assign',
    'vms.view',
    'vms.manage',
    'utilities.view',
    'utilities.manage',
    'inventory.view',
    'inventory.manage',
    'staff.view',
    'vendors.view',
    'reports.view',
    'notifications.view',
    'profile.view',
    'profile.edit',
  ],
  
  // MST (Multi-Service Technician) - field operations
  mst: [
    'dashboard.view',
    'dashboard.mst',
    'tickets.view',
    'tickets.create',
    'tickets.edit',
    'tickets.assign.self',
    'tickets.close',
    'vms.view',
    'vms.checkin',
    'utilities.view',
    'utilities.log',
    'inventory.view',
    'inventory.scan',
    'sop.view',
    'sop.execute',
    'shift.manage',
    'notifications.view',
    'profile.view',
    'profile.edit',
  ],
  
  // Tenant - limited access
  tenant: [
    'dashboard.view',
    'dashboard.tenant',
    'tickets.view',
    'tickets.create',
    'tickets.edit.own',
    'tickets.cancel.own',
    'rooms.view',
    'rooms.book',
    'vms.view.own',
    'vms.preregister',
    'documents.view',
    'billing.view',
    'notifications.view',
    'profile.view',
    'profile.edit',
  ],
  
  // Vendor - external contractor access
  vendor: [
    'dashboard.view',
    'dashboard.vendor',
    'tickets.view.assigned',
    'tickets.update',
    'inventory.view',
    'sop.view',
    'notifications.view',
    'profile.view',
    'profile.edit',
  ],
};

// Tab configuration by role
export interface TabConfig {
  name: string;
  title: string;
  icon: string;
  requiredCapability: string;
}

export const ROLE_TABS: Record<UserRole, TabConfig[]> = {
  org_admin: [
    { name: 'overview', title: 'Home', icon: 'home-outline', requiredCapability: 'dashboard.view' },
    { name: 'tickets', title: 'Tickets', icon: 'document-text-outline', requiredCapability: 'tickets.view' },
    { name: 'vms', title: 'VMS', icon: 'people-outline', requiredCapability: 'vms.view' },
    { name: 'utilities', title: 'Utilities', icon: 'flash-outline', requiredCapability: 'utilities.view' },
    { name: 'more', title: 'More', icon: 'grid-outline', requiredCapability: 'settings.view' },
  ],
  property_admin: [
    { name: 'overview', title: 'Home', icon: 'home-outline', requiredCapability: 'dashboard.view' },
    { name: 'tickets', title: 'Tickets', icon: 'document-text-outline', requiredCapability: 'tickets.view' },
    { name: 'vms', title: 'VMS', icon: 'people-outline', requiredCapability: 'vms.view' },
    { name: 'utilities', title: 'Utilities', icon: 'flash-outline', requiredCapability: 'utilities.view' },
    { name: 'more', title: 'More', icon: 'grid-outline', requiredCapability: 'settings.view' },
  ],
  mst: [
    { name: 'overview', title: 'Home', icon: 'home-outline', requiredCapability: 'dashboard.view' },
    { name: 'tickets', title: 'Tickets', icon: 'document-text-outline', requiredCapability: 'tickets.view' },
    { name: 'vms', title: 'VMS', icon: 'people-outline', requiredCapability: 'vms.view' },
    { name: 'inventory', title: 'Stock', icon: 'cube-outline', requiredCapability: 'inventory.view' },
    { name: 'sop', title: 'SOPs', icon: 'list-outline', requiredCapability: 'sop.view' },
  ],
  tenant: [
    { name: 'overview', title: 'Home', icon: 'home-outline', requiredCapability: 'dashboard.view' },
    { name: 'tickets', title: 'Requests', icon: 'document-text-outline', requiredCapability: 'tickets.view' },
    { name: 'notifications', title: 'Alerts', icon: 'notifications-outline', requiredCapability: 'notifications.view' },
    { name: 'documents', title: 'Docs', icon: 'folder-outline', requiredCapability: 'documents.view' },
    { name: 'rooms', title: 'Rooms', icon: 'calendar-outline', requiredCapability: 'rooms.view' },
    { name: 'more', title: 'More', icon: 'person-outline', requiredCapability: 'profile.view' },
  ],
  vendor: [
    { name: 'overview', title: 'Home', icon: 'home-outline', requiredCapability: 'dashboard.view' },
    { name: 'tickets', title: 'Jobs', icon: 'document-text-outline', requiredCapability: 'tickets.view.assigned' },
    { name: 'inventory', title: 'Stock', icon: 'cube-outline', requiredCapability: 'inventory.view' },
    { name: 'sop', title: 'SOPs', icon: 'list-outline', requiredCapability: 'sop.view' },
    { name: 'profile', title: 'Profile', icon: 'person-outline', requiredCapability: 'profile.view' },
  ],
};

// Helper functions
export function hasCapability(role: UserRole, capability: string): boolean {
  const capabilities = CAPABILITY_MATRIX[role] || [];
  
  // Check exact match
  if (capabilities.includes(capability)) return true;
  
  // Check wildcard (e.g., 'tickets.view' matches 'tickets.view.own')
  const parts = capability.split('.');
  for (let i = parts.length - 1; i > 0; i--) {
    const wildcard = parts.slice(0, i).join('.') + '.*';
    if (capabilities.includes(wildcard)) return true;
  }
  
  return false;
}

export function getTabsForRole(role: UserRole): TabConfig[] {
  return ROLE_TABS[role] || ROLE_TABS.tenant;
}

export function canAccessTab(role: UserRole, tabName: string): boolean {
  const tabs = getTabsForRole(role);
  const tab = tabs.find(t => t.name === tabName);
  if (!tab) return false;
  return hasCapability(role, tab.requiredCapability);
}
