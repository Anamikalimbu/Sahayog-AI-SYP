/**
 * @file JSDoc Type Definitions for Sahayog AI
 * Compensates for the strict no-TypeScript rule by providing explicit IDE type safety.
 */

/**
 * @typedef {'citizen' | 'volunteer' | 'coordinator' | 'admin'} Role
 */

/**
 * @typedef {'not_required' | 'pending' | 'approved' | 'rejected'} ApprovalStatus
 */

/**
 * @typedef {Object} VolunteerProfile
 * @property {string[]} skills
 * @property {string|null} vehicle_type
 * @property {boolean} is_available
 */

/**
 * @typedef {Object} User
 * @property {string} id
 * @property {string} full_name
 * @property {string} email
 * @property {Role} role
 * @property {string[]} permissions
 * @property {ApprovalStatus} approval_status
 * @property {string} preferred_language
 * @property {boolean} is_active
 * @property {string|null} [phone]
 * @property {string|null} [department_id]
 * @property {VolunteerProfile} [volunteer_profile]
 * @property {string} [created_at]
 * @property {string} [updated_at]
 */

/**
 * @typedef {Object} SessionInfo
 * @property {string} id
 * @property {string} family_id
 * @property {string|null} user_agent
 * @property {string|null} ip
 * @property {boolean} remember
 * @property {string} created_at
 * @property {string|null} last_used_at
 * @property {boolean} is_current
 */

/**
 * @typedef {Object} PublicStats
 * @property {number} active_incidents
 * @property {number} resolved_today
 * @property {number} resources_available
 * @property {string} updated_at
 * @property {boolean} demo_mode
 */

/**
 * @typedef {Object} AlertItem
 * @property {string} id
 * @property {'info' | 'warning' | 'critical'} level
 * @property {string} title
 * @property {string} body
 * @property {string|null} district
 * @property {string} created_at
 * @property {string|null} expires_at
 */

/**
 * @typedef {Object} SafetyTipItem
 * @property {string} id
 * @property {string} hazard
 * @property {string} text_en
 * @property {string} text_ne
 */

/**
 * @typedef {Object} EmergencyContactItem
 * @property {string} id
 * @property {string} name_en
 * @property {string} name_ne
 * @property {string} number
 * @property {number} priority
 */

export {};
