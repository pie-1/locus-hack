const bcrypt = require("bcryptjs");
const User = require("../../models/User");
const Unit = require("../../models/Unit");
const { signToken } = require("../../middleware/auth");

const POLICE_ROLES = ["calltaker", "officer", "supervisor", "admin"];

const VALID_DEPT_TYPES = [
  "station",
  "dpo",
  "mpo",
  "cyber_bureau",
  "control_room",
  "women_children",
];

async function register({
  name,
  email,
  phone,
  password,
  role,
  unitId = null,
  badgeId = null,
  rank = null,
  citizenNo = null,
  district = null,
  location = null,
  departmentName = null,
  departmentType = null,
  addressLabel = null,
}) {
  if (!name || !password || password.length < 6) {
    throw Object.assign(
      new Error("Name and a password of at least 6 characters are required."),
      { status: 400 }
    );
  }

  const isPolice = POLICE_ROLES.includes(role);
  const isDepartment = role === "department";
  const isCitizen = role === "citizen";

  if (isPolice) {
    if (!email) throw Object.assign(new Error("Email is required for police accounts."), { status: 400 });
    if (!badgeId) throw Object.assign(new Error("Badge / serial number is required."), { status: 400 });
    const exists = await User.findOne({ $or: [{ email: email.toLowerCase() }, { badgeId }] });
    if (exists) {
      throw Object.assign(new Error("An account with this email or badge already exists."), { status: 409 });
    }
  } else if (isDepartment) {
    if (!email) throw Object.assign(new Error("Email is required for department accounts."), { status: 400 });
    if (!phone) throw Object.assign(new Error("Phone number is required for department accounts."), { status: 400 });
    if (!departmentName) throw Object.assign(new Error("Department name is required."), { status: 400 });
    if (!departmentType) throw Object.assign(new Error("Department type is required."), { status: 400 });
    if (!VALID_DEPT_TYPES.includes(departmentType)) {
      throw Object.assign(new Error("Unknown department type."), { status: 400 });
    }
    // Location is now optional: coordinates OR a plain address string is enough.
    const hasCoords = location?.lat != null && location?.lng != null;
    const hasAddress = Boolean(addressLabel && addressLabel.trim());
    if (!hasCoords && !hasAddress) {
      throw Object.assign(
        new Error("Provide either coordinates or an address for the department."),
        { status: 400 }
      );
    }
    const exists = await User.findOne({ $or: [{ email: email.toLowerCase() }, { phone }] });
    if (exists) {
      throw Object.assign(new Error("An account with this email or phone already exists."), { status: 409 });
    }
  } else if (isCitizen) {
    if (!phone) throw Object.assign(new Error("Phone number is required for citizen accounts."), { status: 400 });
    const exists = await User.findOne({ phone });
    if (exists) {
      throw Object.assign(new Error("An account with this phone already exists."), { status: 409 });
    }
  } else {
    throw Object.assign(new Error("Unknown role."), { status: 400 });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const doc = {
    name: name.trim(),
    passwordHash,
    role,
    unitId,
    badgeId,
    rank,
    citizenNo,
    district,
    departmentName,
    departmentType,
    addressLabel,
  };
  if (email) doc.email = email.toLowerCase();
  if (phone) doc.phone = phone;
  if (location) doc.location = location;

  const user = await User.create(doc);

  // Department accounts: create or link a Unit so citizens see it on the map
  if (isDepartment) {
    const lat = location?.lat != null ? location.lat : null;
    const lng = location?.lng != null ? location.lng : null;
    const label = (location?.addressLabel || addressLabel || "").trim() || null;

    const unit = await Unit.create({
      name: departmentName,
      type: departmentType,
      district: district || "Unknown",
      municipality: label,
      phone,
      lat,
      lng,
    });

    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          unitId: unit._id,
          ...(label && !user.location?.addressLabel
            ? { "location.addressLabel": label }
            : {}),
        },
      }
    );
    user.unitId = unit._id;
  }

  return { user, token: signToken(user) };
}

async function login({ identifier, email, phone, password }) {
  const id = identifier || email || phone;
  if (!id || !password) {
    throw Object.assign(new Error("Credentials are required."), { status: 400 });
  }

  const query = id.includes("@") ? { email: id.toLowerCase() } : { phone: id };
  const user = await User.findOne(query);
  if (!user) throw Object.assign(new Error("Invalid credentials."), { status: 401 });

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) throw Object.assign(new Error("Invalid credentials."), { status: 401 });

  return { user, token: signToken(user) };
}

async function enrollFace({ userId, faceDescriptor }) {
  if (!Array.isArray(faceDescriptor) || faceDescriptor.length !== 128) {
    throw Object.assign(new Error("faceDescriptor must be 128 numbers."), { status: 400 });
  }
  await User.updateOne({ _id: userId }, { $set: { faceDescriptor } });
}

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email || null,
    phone: user.phone || null,
    role: user.role,
    unitId: user.unitId || null,
    badgeId: user.badgeId || null,
    rank: user.rank || null,
    district: user.district || null,
    departmentName: user.departmentName || null,
    departmentType: user.departmentType || null,
    addressLabel: user.addressLabel || null,
    location: user.location || null,
  };
}

module.exports = { register, login, enrollFace, publicUser };