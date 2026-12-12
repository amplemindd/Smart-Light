// Smart Light - simple version (Arduino IDE se upload karein)
// Board: "ESP32 Dev Module"   Baud: 115200
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>

// ====== SIRF YE 4 CHEEZEIN BADLEIN ======
const char* WIFI_NAME = "realme 10";
const char* WIFI_PASS = "12345679";
const char* SERVER    = "https://sort2hq38g.c40.airoapp.ai";
const int   RELAY_PIN = 5;       // relay module ka IN is pin se jodein
// ========================================

const bool ACTIVE_LOW = true;    // ON/OFF ulta ho to false karein

WiFiClientSecure client;
bool lightOn = false;

void setRelay(bool on) {
  lightOn = on;
  digitalWrite(RELAY_PIN, (on == ACTIVE_LOW) ? LOW : HIGH);
}

void setup() {
  Serial.begin(115200);
  delay(500);
  pinMode(RELAY_PIN, OUTPUT);
  setRelay(false);

  // Start par relay 2 baar click karega (test)
  for (int i = 0; i < 2; i++) { setRelay(true); delay(600); setRelay(false); delay(600); }
  Serial.println("Relay test done");

  client.setInsecure();
  WiFi.mode(WIFI_STA);
  WiFi.setSleep(false);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WIFI_NAME, WIFI_PASS);
  Serial.print("WiFi connecting");
  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }
  Serial.println("\nWiFi OK: " + WiFi.localIP().toString());
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) { delay(500); return; }

  HTTPClient http;
  http.setTimeout(12000);
  http.begin(client, String(SERVER) + "/api/device");
  http.addHeader("x-state", lightOn ? "1" : "0");
  int code = http.GET();
  if (code == 200) {
    String s = http.getString();
    s.trim();
    if (s == "1" && !lightOn) { setRelay(true);  Serial.println("Light ON"); }
    if (s == "0" && lightOn)  { setRelay(false); Serial.println("Light OFF"); }
  } else {
    Serial.println("Server error code: " + String(code));
    delay(2000);
  }
  http.end();
  delay(200);
}
