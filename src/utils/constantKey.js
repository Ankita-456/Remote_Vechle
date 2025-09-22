const CONST_KEY = {
    STATUS: {
        INACTIVE: 0,
        ACTIVE: 1,
        DELETED: 2,
    },
    ROLE: {
        SUPER_ADMIN: 'Super_Admin',
        INSURENCE_ADMIN: 'Insurance_Admin',
        USER: 'User'
    },
    STATUS_MAP: {
        active: 'Active',
        suspend: 'Suspend',
    },
    INSURENCE_ADMIN_MODULE : {
        DASHBOARD : 'Dashboard',
        ASSESSMENTS_MANAGEMNT : 'Assessments Management',
        CUSTOMER_MANAGEMENT : 'Customer Management',
        SUBADMIN_MANAGEMENT : 'Sub-Admin Management',
        HELP_SUPPORT : 'Help And Support'
    },
    PRIVILEGE_TYPE : {
        ADD : 'Add',
        EDIT : 'Edit',
        VIEW : 'View',
        DELETE : 'Delete'
    }
}

module.exports = CONST_KEY