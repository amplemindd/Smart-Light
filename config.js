// PASSWORD GoDaddy ke secrets se aata hai
const { PORT = 3000, PASSWORD = "" } = process.env;
if (PASSWORD.length < 12) {
  console.error("PASSWORD secret set karein (kam se kam 12 characters)");
  process.exit(1);
}
module.exports = { PORT, PASSWORD };
