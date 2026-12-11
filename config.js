// Secrets GitHub me nahi jaate: GoDaddy ke environment variables se aate hain
const { PORT = 3000, PASSWORD = "", DEVICE_KEY = "" } = process.env;
if (PASSWORD.length < 12 || DEVICE_KEY.length < 12) {
  console.error("PASSWORD aur DEVICE_KEY environment variables set karein (kam se kam 12 characters)");
  process.exit(1);
}
module.exports = { PORT, PASSWORD, DEVICE_KEY };
