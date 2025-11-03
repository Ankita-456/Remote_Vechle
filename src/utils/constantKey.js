const CONST_KEY = {
    STATUS: {
        INACTIVE: 0,
        ACTIVE: 1,
        DELETED: 2,
        SUSPENDED: 3,
        PENDING: 4,
        COMPLETED: 5,
        EXPIRED: 6,
        SUBMITTED: 7,
        REJECTED: 8,
        FLAGGED_FOR_REVIEW: 9,
        BLOCKED: 10,
        UNBLOCKED: 11
    },
    ROLE: {
        SUPER_ADMIN: 'Super_Admin',
        INSURENCE_ADMIN: 'Insurance_Admin',
        USER: 'User'
    },
    INSURENCE_ADMIN_MODULE: {
        DASHBOARD: 'Dashboard',
        ASSESSMENTS_MANAGEMNT: 'Assessments Management',
        CUSTOMER_MANAGEMENT: 'Customer Management',
        SUBADMIN_MANAGEMENT: 'Sub-Admin Management',
        HELP_SUPPORT: 'Help And Support'
    },
    PRIVILEGE_TYPE: {
        ADD: 'Add',
        EDIT: 'Edit',
        VIEW: 'View',
        DELETE: 'Delete',
        EDIT_ACTIONS: 'Edit_Action',
        ALL: 'All'
    },
    ASSESSMENT_STATUS: {
        PENDING: 'Pending',
        COMPLETED: 'Completed',
        EXPIRED: 'Expired',
        FLAGGED_REVIEW: 'Flagged',
    },
    ASSESSMENT_FILTER_SUPERADMIN: {
        TODAY: 'today',
        WEEK: 'week',
        MONTH: 'month',
        YEAR: 'year',
        CUSTOM: 'custom'
    },
    TENANT_LANGUAGE: {
        ENGLISH: "en",
        RUSSIAN: "ru",
        GREEK: "gr",
        HIBRU: "hb"
    },
    TICKET_STATUS: {
        RESOLVED: 0,
        IN_PROGRESS: 1
    }
}

module.exports = CONST_KEY