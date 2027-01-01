# PowermeterBoard

PowermeterBoard is an ESP8266-based device designed to read energy pulses from DDS238 power meters via GPIO and report cumulative and instant power data directly to Home Assistant using MQTT and the custom HALib library. 
It features a local web configuration interface and extremely resilient WiFi/MQTT connectivity.

## WiFi Manager Behavior

The WiFi Manager implements a robust state machine to handle network connectivity:

1. **Boot Sequence**:
   - If valid WiFi settings exist, the device starts in Station (STA) mode.
   - If no settings exist, it starts in Access Point (AP) mode for configuration.

2. **Connection Monitoring**:
   - The device continuously monitors the WiFi status.
   - **Zombie Detection**: Every 2 minutes, if connected, it attempts to open a TCP connection to the gateway (port 80). If this fails twice, the connection is marked as "Zombie" (connected but no internet/network access), and a reconnection cycle is forced.

3. **Recovery Strategy (Connection Lost)**:
   - When connection is lost, a recovery timer starts.
   - **Retry Interval**: The device attempts to reconnect to the saved SSID every 20 seconds.
   - **Phase 1 (First 15 minutes)**: The device forces **STA Only** mode. The Access Point is disabled to prioritize resources for reconnection.
   - **Phase 2 (After 15 minutes)**: If still disconnected, the device switches to **AP + STA** mode. This enables the internal Access Point (allowing user reconfiguration) while continuing to attempt reconnection in the background.

4. **Restoration**:
   - As soon as the connection is successfully restored (and verified), the device automatically switches back to **STA Only** mode, disabling the Access Point.

## LED Status (Blinker)

The onboard LED provides visual feedback on the device state using specific blink patterns:

- **Heartbeat (1 flash of 10ms every 30s)**:
  - System is fully operational.
  - WiFi is connected.
  - MQTT is connected.

- **1 Blink**:
  - WiFi is connected.
  - MQTT is **disconnected**.

- **2 Blinks**:
  - Device is in **Access Point (AP)** mode (or waiting for config).

- **3 Blinks**:
  - WiFi Station (STA) is **disconnected**.
  - Device is currently trying to connect to the WiFi network.

- **5 Blinks**:
  - **Zombie State** detected.
  - WiFi appears connected, but the gateway is unreachable.

## Web Interface & Data Dictionary (WebSocket SPA)

The web UI uses a Single Page Application (SPA) architecture communicating via WebSockets. It sends `req_vars` JSON requests with an array of keys to dynamically populate its DOM elements. 

The following variables are available throughout the system and resolved by the combined `stringProcessor` layers:

### System & Debug variables
* `RELEASE`: Firmware build version
* `EEPROM`: Total EEPROM space allocated
* `FS_STARTED`: Is filesystem started (YES/NO)
* `FS_USED`: Filesystem bytes used
* `FS_TOTAL`: Filesystem total capacity
* `BLINKER_STATE`: Current textual state of the LED blinker

### Wifi variables
* `SSIDNAME`: The currently configured WiFi SSID
* `WIFICONNECTIONSTATUS`: Textual connection state ("Connected" or "Not connected")
* `WIFINETWORKIP`: Current explicit IP Address or "Not connected"
* `WIFIRSSI`: WiFi signal strength in dBm

### MQTT & Powermeter variables
* `NODENAME`: Name of the device
* `MQTTDOMAIN`: MQTT Broker Hostname or IP
* `MQTTPORT`: MQTT Broker Port
* `MQTTLOGIN`: MQTT User
* `MQTTPWD`: MQTT Password
* `MQTTCONNECTIONSTATUS`: "Connected" or "Disconnected"

## WiFi Configuration from Web UI

From `/pmb/index.htm`, click the **gear icon** in the **Wifi** section header to open the **WiFi Settings** dialog.
Saving sends a **`POST /pmb/wifi`** request with a JSON body (`{ "ssid_name": "...", "ssid_key": "..." }`), keeping credentials out of the URL. Settings are committed to EEPROM via `WifiManager::storeSettings()` before rebooting.

> **WiFi AP Compatibility (ESP8266 NonOS SDK 2.2.2):** For maximum stability, connect the board to a **2.4 GHz `WPA2-PSK / AES`** SSID with **`PMF: Disable`** (mixed `WPA2/WPA3` + `PMF: Capable` can trigger `pm_send_nullfunc` watchdog resets).

## Home Assistant Diagnostic Sensors

The board exposes 6 diagnostic entities to Home Assistant (using `HomeAssistantLibrary >= 0.3.11`):
* `Free_Memory`: Current free heap in bytes
* `Memory_Fragmentation`: Heap fragmentation percentage
* `WiFi_Signal`: WiFi RSSI in dBm
* `Network_State`: WiFi connection state
* `MQTT_Status`: MQTT connection state
* `Reset_Reason`: Last reboot reason / exception info (with OOM MinHeap probe)

## Release Notes — v0.2.640

* **Stability & RAM Optimization:**
  * Replaced `AESLib.h` with `AES.h` + `xbase64.h` (~11–12 KB DRAM freed, ~172 KB Flash freed, heap fragmentation reduced from ~26% to ~1–4%).
  * Removed `-fexceptions` and `-D ASYNCWEBSERVER_REGEX`.
  * Added WiFi radio/connectivity timeouts, moved `WiFi.setSleepMode(WIFI_NONE_SLEEP)` before WiFi setup, and deferred `MDNS`/`ArduinoOTA.begin()` out of `onStationModeGotIP`.
  * Guarded WebSocket broadcasts when `ws.count() == 0`.
* **MQTT & Home Assistant (`HomeAssistantLibrary v0.3.11`):**
  * Fixed DDS238 restore sync (prevents false kWh spikes on reconnect).
  * Deferred MQTT callbacks, progressive component sync, `keepAlive(60)`.
  * Fixed `SC_NONE` discovery validation error and uninitialized `0`/empty diagnostic flickers (`m_hasValue`).
  * Added 6 diagnostic sensors including `Reset_Reason`.
* **Web UI & EEPROM Fix:**
  * Added WiFi settings dialog (`POST /pmb/wifi` JSON payload) in `/pmb/index.htm`.
  * Fixed missing `EEPROMEX.commit()` in `WifiManager::storeSettings()` and moved `storeSettings()` to the top of `WIFIManagerClass::loop()`.

## Hardware

Hardware design files for the **tested PCB `v0.1` (`Board Release 0.1`)** are available in [`doc/src/`](doc/src/):

* **PCB Source (EasyEDA JSON, tested `v0.1`):** [Board Release 0.1_2020-11-07_19-08-57.json](doc/src/Board%20Release%200.1_2020-11-07_19-08-57.json)
* **PCB Preview (`v0.1`):** [PCB_Board Release 0.1_2020-11-07_19-10-00.png](doc/src/PCB_Board%20Release%200.1_2020-11-07_19-10-00.png)
* **Schematic (SVG):** [Schematic_DDS238-1 Bis_2020-11-07_19-10-26.svg](doc/src/Schematic_DDS238-1%20Bis_2020-11-07_19-10-26.svg)
* **Gerber Files:** [Gerber_Board Release 0.1_2020-07-01_17-46-42.zip](doc/src/Gerber_Board%20Release%200.1_2020-07-01_17-46-42.zip)

> [!WARNING]
> **Before ordering PCBs:**
> * The Gerber archive (`2020-07-01`) is **4 months older** than the tested PCB JSON / PNG / SVG exports (`2020-11-07`). Regenerate Gerbers from the EasyEDA `.json` source before manufacturing.
> * The PCB silkscreen/footprint is **`NodeMcu V3` (LoLin, wide footprint)**, whereas `platformio.ini` builds for **`nodemcuv2` (Amica, narrow footprint)** — firmware is compatible, but check the physical board width.
> * `v0.1` has **no external pull-up resistors or RC debounce filters** on `PM1`–`PM10` (it relies on the ESP8266 internal `INPUT_PULLUP`). Long S0 cables may pick up noise on `CHANGE` interrupts.

### PCB `v0.1` Pinout & S0 Compatibility

`HAAdapterDDS238` configures every `PMx` pin as `INPUT_PULLUP` with `attachInterrupt(..., CHANGE)` for **S0 open-collector pulse outputs** (pulling LOW to `GND`):

| Connector | NodeMCU Pin | ESP8266 GPIO | Status (S0 `INPUT_PULLUP`) | Conditions / Notes |
| :--- | :---: | :---: | :--- | :--- |
| **`PM2`** | `D2` | `GPIO4` | OK | Fully safe for S0 pulses (no boot strapping, no UART). |
| **`PM3`** | `D1` | `GPIO5` | OK | Fully safe for S0 pulses (no boot strapping, no UART). |
| **`PM4`** | `D5` | `GPIO14` | OK | Fully safe for S0 pulses (no boot strapping, no UART). |
| **`PM5`** | `D6` | `GPIO12` | OK | Fully safe for S0 pulses (no boot strapping, no UART). |
| **`PM6`** | `D7` | `GPIO13` | OK | Fully safe for S0 pulses (no boot strapping, no UART). |
| **`PM1`** | `D3` | `GPIO0` | Caution | **Boot strapping pin** (`HIGH` required at boot). If an S0 pulse holds `LOW` during reset/power-on, the ESP8266 enters flash mode. |
| **`PM7`** | `D8` | `GPIO15` | **Not compatible** | NodeMCU has an onboard **~10 kΩ pull-down** (`LOW` required at boot). It overrides the internal `INPUT_PULLUP`, keeping the pin stuck `LOW` so S0 pulses cannot be detected. |
| **`PM8`** | `D9` (`RX`) | `GPIO3` | Caution | Shared with **USB-UART RX**. The onboard USB-serial chip may interfere with the signal or USB flashing. |
| **`PM9`** | `D10` (`TX`) | `GPIO1` | Caution | Shared with **USB-UART TX**. Outputs 74880 baud boot logs (possible false ticks) and conflicts if Serial debug is enabled. |
| **`PM10`** | `D4` | `GPIO2` | Caution | **Boot strapping pin** (`HIGH` required at boot) + onboard ESP-12E LED. Usable only since firmware status `LED` was moved to `PMB_LED` (`D0`). |
| **`LED` (`U2`)** | `D0` | `GPIO16` | OK | External status LED via 470 Ω (`R10`) to `3.3V` (active-LOW). `GPIO16` has no interrupt support, making it ideal for the LED. |

![PCB Preview](doc/src/PCB_Board%20Release%200.1_2020-11-07_19-10-00.png)

## License

This project is licensed under the [MIT License](LICENSE).
