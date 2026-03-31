const { PrismaClient, UserRole } = require("@prisma/client");
const bcrypt = require("bcrypt");

const prisma = new PrismaClient();

async function main() {
  const adminPasswordHash = await bcrypt.hash("admin123", 10);
  const handlerPasswordHash = await bcrypt.hash("handler123", 10);

  await prisma.user.upsert({
    where: { email: "admin@gmail.com" },
    update: {
      fullName: "System Administrator",
      phone: "0700000000",
      passwordHash: adminPasswordHash,
      role: UserRole.admin,
      isVerified: true,
    },
    create: {
      fullName: "System Administrator",
      email: "admin@gmail.com",
      phone: "0700000000",
      passwordHash: adminPasswordHash,
      role: UserRole.admin,
      isVerified: true,
    },
  });

  await prisma.user.upsert({
    where: { email: "handler1@gmail.com" },
    update: {
      fullName: "Handler One",
      phone: "0780000001",
      passwordHash: handlerPasswordHash,
      role: UserRole.handler,
      isVerified: true,
    },
    create: {
      fullName: "Handler One",
      email: "handler1@gmail.com",
      phone: "0780000001",
      passwordHash: handlerPasswordHash,
      role: UserRole.handler,
      isVerified: true,
    },
  });

  await prisma.user.upsert({
    where: { email: "handler2@gmail.com" },
    update: {
      fullName: "Handler Two",
      phone: "0780000002",
      passwordHash: handlerPasswordHash,
      role: UserRole.handler,
      isVerified: true,
    },
    create: {
      fullName: "Handler Two",
      email: "handler2@gmail.com",
      phone: "0780000002",
      passwordHash: handlerPasswordHash,
      role: UserRole.handler,
      isVerified: true,
    },
  });

  await prisma.user.upsert({
    where: { email: "handler3@gmail.com" },
    update: {
      fullName: "Handler Three",
      phone: "0780000003",
      passwordHash: handlerPasswordHash,
      role: UserRole.handler,
      isVerified: true,
    },
    create: {
      fullName: "Handler Three",
      email: "handler3@gmail.com",
      phone: "0780000003",
      passwordHash: handlerPasswordHash,
      role: UserRole.handler,
      isVerified: true,
    },
  });

  console.log("Staff accounts reset successfully.");
  console.log("Admin login: admin@gmail.com / admin123");
  console.log("Handler login: handler1@gmail.com / handler123");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });