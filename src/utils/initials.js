const Role = require("../models/role");
const User = require("../models/user");
const CONST_KEY = require("./constantKey");
const bcrypt = require("bcrypt");

const runInitialDBScript = async () => {
  // Default role data
  const defaultRoles = [
    { role: CONST_KEY.ROLE.SUPER_ADMIN },
    { role: CONST_KEY.ROLE.INSURENCE_ADMIN },
    { role: CONST_KEY.ROLE.USER },
  ];

  // Function to create default roles
  async function createDefaultRole() {
    try {
      const count = await Role.countDocuments();
      if (count === 0) {
        await Role.insertMany(defaultRoles);
      }
    } catch (error) {
      console.error("Error creating default roles:", error);
    }
  }

  // Function to create default users
  async function createDefaultUser() {
    try {
      const superAdminRoleData = await Role.findOne({ role: CONST_KEY.ROLE.SUPER_ADMIN });

      if (!superAdminRoleData) {
        console.error("Roles not found");
        return;
      }

      const hashedPassword = await bcrypt.hash("password123", 10);
      const defaultUsers = [
        {
          email: "john.doe@example.com",
          password: hashedPassword,
          role_id: superAdminRoleData._id,
          name: "John Doe",
          phone_number: "1234567890",
          status: CONST_KEY.STATUS.ACTIVE,
        },
        {
          email: "super_admin@example.com",
          password: hashedPassword,
          role_id: superAdminRoleData._id,
          name: "Super Admin",
          phone_number: "9876543210",
          status: CONST_KEY.STATUS.ACTIVE,
        },
      ];
      const existingAdmins = await User.find({ role_id: superAdminRoleData._id });
      if (existingAdmins.length === 0) {
        await User.insertMany(defaultUsers);
      }
    } catch (error) {
      console.error("Error creating default users:", error);
    }
  }

  //*** Initials Script ***
  await createDefaultRole()
  await createDefaultUser()
};
module.exports = runInitialDBScript;