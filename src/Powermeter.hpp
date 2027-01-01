#ifndef POWERMETER_H
#define POWERMETER_H

#pragma once

#include "HALib/HALib.h"

struct PowermeterDef
{
    uint8_t dIO = 255;
    char name[25] = {};
    int nbTickByKW = 0;
    int voltage = 0;
    int maxAmp = 0;
};

// PCB v0.1 (Board Release 0.1_2020-11-07_19-08-57) NodeMCU V3 (LoLin) pin mapping.
// All PM inputs are configured by HAAdapterDDS238 as INPUT_PULLUP with attachInterrupt(..., CHANGE)
// for S0 open-collector pulse outputs (active-LOW to GND).
// No external pull-up or RC debounce filter is present on PCB v0.1.
static const uint8_t PM1 = D3;  // GPIO0  - CAUTION: boot strapping pin (must be HIGH at boot; S0 LOW at reset enters flash mode)
static const uint8_t PM2 = D2;  // GPIO4  - OK (safe for S0)
static const uint8_t PM3 = D1;  // GPIO5  - OK (safe for S0)
static const uint8_t PM4 = D5;  // GPIO14 - OK (safe for S0)
static const uint8_t PM5 = D6;  // GPIO12 - OK (safe for S0)
static const uint8_t PM6 = D7;  // GPIO13 - OK (safe for S0)
static const uint8_t PM7 = D8;  // GPIO15 - NOT S0-COMPATIBLE: NodeMCU has onboard ~10k pull-down (must be LOW at boot), overrides INPUT_PULLUP
static const uint8_t PM8 = D9;  // GPIO3  - CAUTION: shared with USB-UART RX (may interfere with serial/flashing or be driven by USB bridge)
static const uint8_t PM9 = D10; // GPIO1  - CAUTION: shared with USB-UART TX (outputs 74880 baud boot logs; conflicts if Serial debug is enabled)
static const uint8_t PM10 = D4; // GPIO2  - CAUTION: boot strapping pin (must be HIGH at boot) + onboard ESP-12E LED; freed since main.cpp uses PMB_LED (D0)
static const uint8_t PMB_LED = D0; // GPIO16 - External status LED U2 (active-LOW via 470R to 3.3V); no interrupt support, ideal for LED

static const uint8_t PowermeterIndexToBoardIO[10] = {PM1, PM2, PM3, PM4, PM5, PM6, PM7, PM8, PM9, PM10};
static const uint8_t BoardIOToPowermeterIndex[16] = {0, 8, 9, 7, 1, 2, 255, 255, 255, 255, 255, 255, 4, 5, 3, 6};

class Powermeter
{
public:
    Powermeter(PowermeterDef p_Definition, DDS238Data p_Values, HADevice *p_pHADevice, HA_DDS238_PERSISTENT_FUNCTION p_PersistenceFunction, size_t p_RTCOffset)
    {
        // keep powermeter definition
        m_Definition = p_Definition;

        // create HomeAssistant Adapter
        m_pPowermeterAdapter = new HAAdapterDDS238(
            (const char *)p_Definition.name,
            p_Definition.dIO,
            p_Definition.nbTickByKW,
            p_Definition.voltage,
            p_Definition.maxAmp,
            p_PersistenceFunction,
            true);
        m_pPowermeterAdapter->setupRTCPersistence(p_RTCOffset);

        // setup HomeAssistant Adapter
        m_pPowermeterAdapter->restore(p_Values);

        m_pPowermeterAdapter->setup();

        // link HomeAssistant Adapter to device
        m_pPowermeterAdapter->setDevice(p_pHADevice);
    }
    virtual ~Powermeter()
    {
        if (NULL != m_pPowermeterAdapter)
        {
            delete m_pPowermeterAdapter;
        }
    }

    PowermeterDef getDefinition()
    {
        return m_Definition;
    }
    int toJsonDebug(char *jsonBuffer, size_t length)
    {
        if (m_pPowermeterAdapter)
        {
            return m_pPowermeterAdapter->toJsonDebug(jsonBuffer, length);
        }
        return 0;
    }
    String stringProcessor(const String &variable)
    {
        if (m_pPowermeterAdapter)
        {
            return m_pPowermeterAdapter->stringProcessor(variable);
        }
        return "";
    };
    void loop()
    {
        m_pPowermeterAdapter->loop();
    };
    float getInstantPower() const
    {
        if (m_pPowermeterAdapter)
        {
            return m_pPowermeterAdapter->getInstantPower();
        }
        return 0.0f;
    }
    void suspend(boolean state)
    {
        if (m_pPowermeterAdapter)
        {
            m_pPowermeterAdapter->suspend(state);
        }
    }

private:
    PowermeterDef m_Definition;
    HAAdapterDDS238 *m_pPowermeterAdapter;
};

#endif