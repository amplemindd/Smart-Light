// Isme kuch edit nahi karna. WiFi, key aur pin website se set hote hain.
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <Preferences.h>

Preferences prefs;
WiFiClientSecure secureClient;
bool lightOn = false;
String ssid, pass, url, key;
int relayPin;
unsigned long lastPoll = 0, lastWifiTry = 0;
int lastCode = 0;
String rxLine;

void setupRelay(int pin) {
  relayPin = pin;
  lightOn = false;
  digitalWrite(pin, HIGH);  // OFF (active LOW relay)
  pinMode(pin, OUTPUT);
  digitalWrite(pin, HIGH);
}

bool poll() {
  HTTPClient http;
  http.setReuse(false);
  http.setTimeout(15000);
  String full = url + "/api/device";
  if (full.startsWith("https")) http.begin(secureClient, full);
  else http.begin(full);
  http.addHeader("x-device-key", key);
  http.addHeader("x-state", lightOn ? "1" : "0");
  int code = http.GET();
  if (code != lastCode) { lastCode = code; Serial.println("SL:HTTP " + String(code)); }
  if (code == 200) {
    String state = http.getString();
    if (state == "1") { lightOn = true; digitalWrite(relayPin, LOW); }
    else if (state == "0") { lightOn = false; digitalWrite(relayPin, HIGH); }
  }
  http.end();
  return code == 200;
}

bool joinWifi(const String& name, const String& password) {
  WiFi.disconnect();
  delay(200);
  WiFi.begin(name.c_str(), password.c_str());
  for (int i = 0; i < 30 && WiFi.status() != WL_CONNECTED; i++) delay(500);
  return WiFi.status() == WL_CONNECTED;
}

void handleLine(String line) {
  if (line == "PING") { Serial.println("SL:READY v3"); return; }
  if (line.startsWith("TEST\t")) {
    int p = line.substring(5).toInt();
    pinMode(p, OUTPUT);
    for (int i = 0; i < 3; i++) {
      digitalWrite(p, LOW); delay(700);
      digitalWrite(p, HIGH); delay(700);
    }
    digitalWrite(relayPin, lightOn ? LOW : HIGH);
    Serial.println("SL:TEST_DONE");
    return;
  }
  if (line == "SCAN") {
    int n = WiFi.scanNetworks();
    for (int i = 0; i < n; i++) Serial.println("SL:NET " + WiFi.SSID(i));
    Serial.println("SL:SCAN_DONE");
    return;
  }
  if (!line.startsWith("CFG\t")) return;

  String part[5];
  int start = 4;
  for (int i = 0; i < 5; i++) {
    int end = line.indexOf('\t', start);
    if (end < 0) end = line.length();
    part[i] = line.substring(start, end);
    start = min((int)line.length(), end + 1);
  }

  Serial.println("SL:CONNECTING");
  if (!joinWifi(part[0], part[1])) {
    Serial.println("SL:WIFI_FAIL");
    if (ssid.length()) WiFi.begin(ssid.c_str(), pass.c_str());  // purana WiFi
    return;
  }
  Serial.println("SL:WIFI_OK");

  ssid = part[0]; pass = part[1]; url = part[2]; key = part[3];
  digitalWrite(relayPin, HIGH);
  setupRelay(part[4].toInt());
  prefs.putString("ssid", ssid);
  prefs.putString("pass", pass);
  prefs.putString("url", url);
  prefs.putString("key", key);
  prefs.putInt("pin", relayPin);
  Serial.println("SL:SAVED");

  secureClient.stop();
  Serial.println(poll() ? "SL:SERVER_OK" : "SL:SERVER_FAIL");
}

void readSerial() {
  while (Serial.available()) {
    char c = Serial.read();
    if (c == '\n') { handleLine(rxLine); rxLine = ""; }
    else if (c != '\r' && rxLine.length() < 600) rxLine += c;
  }
}

void setup() {
  Serial.setRxBufferSize(1024);
  Serial.begin(115200);
  prefs.begin("light", false);
  setupRelay(prefs.getInt("pin", 5));
  for (int i = 0; i < 2; i++) { digitalWrite(relayPin, LOW); delay(500); digitalWrite(relayPin, HIGH); delay(500); }  // boot par 2 click = naya firmware chal raha hai
  ssid = prefs.getString("ssid", "");
  pass = prefs.getString("pass", "");
  url = prefs.getString("url", "");
  key = prefs.getString("key", "");
  secureClient.setInsecure();  // encrypted, par certificate verify nahi hota
  WiFi.mode(WIFI_STA);
  WiFi.setSleep(false);
  WiFi.setAutoReconnect(true);
  if (ssid.length()) WiFi.begin(ssid.c_str(), pass.c_str());
  Serial.println("SL:READY v3");
}

void loop() {
  readSerial();
  if (WiFi.status() != WL_CONNECTED && ssid.length() && millis() - lastWifiTry > 15000) {
    lastWifiTry = millis();
    WiFi.begin(ssid.c_str(), pass.c_str());
  }
  if (millis() - lastPoll >= 100 && WiFi.status() == WL_CONNECTED && url.length()) {
    poll();
    lastPoll = millis();
  }
}
