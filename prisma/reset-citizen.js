const { PrismaClient, UserRole } = require("@prisma/client");
const bcrypt = require("bcrypt");

const prisma = new PrismaClient();

async function main() {
  const citizenPasswordHash = await bcrypt.hash("citizen123", 10);

  await prisma.user.upsert({
    where: { email: "citizen@gmail.com" },
    update: {
      fullName: "Demo Citizen",
      phone: "0701111111",
      passwordHash: citizenPasswordHash,
      role: UserRole.citizen,
      isVerified: true,
    },
    create: {
      fullName: "Demo Citizen",
      email: "citizen@gmail.com",
      phone: "0701111111",
      passwordHash: citizenPasswordHash,
      role: UserRole.citizen,
      isVerified: true,
    },
  });

  console.log("Citizen demo account reset successfully.");
  console.log("Citizen login: citizen@gmail.com / citizen123");
}

main()
  .catch((e) => {
    console.error("Reset failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });