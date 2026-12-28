var isSettingsDirty = false;
var pmSettings = [];

$(document).on('pagebeforeshow', '#setWIFI', function () {
  $("#wifi_ssid").val($("#ssid").val());
  $("#wifi_pwd").val("");
  $("#wifi_error").hide().text("");
});
function _submitWifiSettings() {
  const ssid = ($("#wifi_ssid").val() || "").trim();
  const key = $("#wifi_pwd").val() || "";
  if (!ssid || ssid.length > 31) {
    $("#wifi_error").text("Please enter a valid SSID (1-31 chars).").show();
    return;
  }
  if (!key || key.length > 63) {
    $("#wifi_error").text("Please enter a valid WiFi password (1-63 chars).").show();
    return;
  }
  $("#wifi_error").hide().text("");
  $("#wifisubmit").prop("disabled", true);
  $.ajax({
    type: "POST",
    url: "./wifi",
    data: JSON.stringify({ ssid_name: ssid, ssid_key: key }),
    contentType: "application/json",
    dataType: "json",
    success: function () {
      $("#ssid").val(ssid);
      $("#wifi_pwd").val("");
      $("#wifisubmit").prop("disabled", false);
      $.mobile.changePage("#landing");
      alert("WiFi settings saved. The board is restarting to connect to '" + ssid + "'.");
    },
    error: function () {
      $("#wifisubmit").prop("disabled", false);
      $("#wifi_error").text("Failed to update WiFi settings.").show();
    }
  });
}
$(document).on("click", "#wifisubmit", function (e) {
  e.preventDefault();
  _submitWifiSettings();
});
$(document).on("submit", "#setWIFIForm", function (e) {
  e.preventDefault();
  _submitWifiSettings();
  return false;
});

$("#setMQTT").on('pagebeforeshow', function () {
  const urlParts = $("#mqtturl").val().split(":");;
  $("#mqtt_url").val(urlParts[1].substring(2));
  $("#mqtt_port").val(urlParts[2]);
  $("#mqtt_login").val($("#mqttlogin").val());
  $("#mqtt_pwd").val($("#mqttpwd").val());
});
$("#setMQTT").on("pagecreate", function () {
  $("#setMQTTForm").validate({
    rules: {
      mqtt_url: {
        required: true,
      },
      mqtt_port: {
        required: true,
      }
    },
    errorPlacement: function (error, element) {
      error.insertAfter(element.parent());
    },
    submitHandler: function (form) {
      const formData = new FormData(form);
      $("#mqtturl").val("mqtt://" + formData.get("mqtt_url") + ":" + formData.get("mqtt_port"));
      $("#mqttlogin").val(formData.get("mqtt_login"));
      $("#mqttpwd").val(formData.get("mqtt_pwd"));

      $.ajax({
        type: "POST",
        url: "./mqtt",
        data: JSON.stringify(Object.fromEntries(formData)),
        contentType: "application/json",
        dataType: "json",
        success: function (data, textStatus, jqXHR) {
          $.mobile.changePage("#landing");
        },
        error: function (data, textStatus, jqXHR) {
          //process error msg
          $.mobile.changePage("#landing");
        }
      });
    }
  });
});

let selectPmSelectInitialized = false;
$("#addPM").on("pageinit", function (event) {
  selectPmSelectInitialized = true;
})
$("#addPM").on("pagecreate", function () {
  $("#createPMForm").validate({
    rules: {
      dIO: {
        required: true,
      },
      name: {
        required: true,
      },
      nbTickByKW: {
        required: true,
        number: true,
        regex: "[0-9]*"
      },
      voltage: {
        number: true,
      },
      maxAmp: {
        number: true,
      },
      cumulative: {
        number: true,
      }
    },
    errorPlacement: function (error, element) {
      error.insertAfter(element.parent());
    },
    submitHandler: function (form) {
      if ($("#createPMForm").valid()) {
        const formData = Object.fromEntries(new FormData(form));
        $.ajax({
          type: "PUT",
          url: "./pm",
          data: JSON.stringify(formData),
          contentType: "application/json",
          dataType: "json",
          success: function (data, textStatus, jqXHR) {
            if (!_isPMSettings(data.dIO)) {
              _addPMSettings(data);
            }
            //_appendNewPowermeterDisplay(data);
            $("#powermeterslist").collapsibleset('refresh');
            $.mobile.changePage("#landing");
          },
          error: function (data, textStatus, jqXHR) {
            //process error msg
            $.mobile.changePage("#landing");
          }
        }
        );
      }
    }
  }
  );
});
$("#editPM").on("pagecreate", function () {
  $("#editPMForm").validate({
    rules: {
      pm_ref: {
        required: true,
      },
      pm_name: {
        required: true,

      },
      pm_nbtick: {
        required: true,
        number: true,
        regex: "[0-9]*"
      },
      pm_voltage: {
        number: true,
      },
      pm_maxamp: {
        number: true,
      },
      pm_value: {
        number: true,
      }
    },
    errorPlacement: function (error, element) {
      error.insertAfter(element.parent());
    },
    submitHandler: function (form) {
      const formData = Object.fromEntries(new FormData(form));
      // formData.dIO = formData.dIO.substring(2);
      formData.pmref = formData.pmref.substring(2);
      // var data = {};
      // for (var pair of formData.entries()) {
      //   data[pair[0]] = pair[1];
      // }
      // data.dIO = data.dIO.substring(2);
      // _updatePMSettings(data);
      // $.mobile.changePage("#landing");
      $.ajax({
        type: "POST",
        url: "./pm",
        data: JSON.stringify(formData),
        contentType: "application/json",
        dataType: "json",
        success: function (data, textStatus, jqXHR) {
          //updatePowermeter(data);
          $("#name" + data.dIO).text(data.name);
          $("#ticks" + data.dIO).val(data.ticks);
          $("#nbticks" + data.dIO).val(data.nbTickByKW);
          // $("#editpm_voltage")[0].selectedIndex = $("#editpm_voltage option[value=" + $("#voltage" + data.dIO).val() + "]").index();
          $("#maxamp" + data.dIO).val(data.maxAmp);
          $("#cumulative" + data.dIO).text(data.cumulative);
          $("#powermeterslist").collapsibleset('refresh');
          $.mobile.changePage("#landing");
        },
        error: function (data, textStatus, jqXHR) {
          //process error msg
          $.mobile.changePage("#landing");
        }
      }
      );
    }
  }
  );
});

// $("#btn-reload").on("click", () => {
//   _downloadSettings();
// });
// $("#btn-upload").on("click", () => {
//   _uploadSettings();
// });

$('body').on('click', 'a[pmedittarget]', function () {
  var pm = $(this).attr("pmedittarget");
  $("#editpm_ref").val("PM" + dioToPmReference[pm]);
  $("#editpm_name").val($("#name" + pm).text());
  $("#editpm_ticks").val($("#ticks" + pm).val());
  $("#editpm_nbtick").val($("#nbticks" + pm).val());
  $("#editpm_voltage")[0].selectedIndex = $("#editpm_voltage option[value=" + $("#voltage" + pm).val() + "]").index();
  $("#editpm_maxamp").val($("#maxamp" + pm).val());
  $("#editpm_value").val($("#cumulative" + pm).text());

  $("body").pagecontainer("change", "#editPM");
  $("select#editpm_voltage").selectmenu("refresh", true);

});
$('body').on('click', 'a[pmdeletetarget]', function () {
  var target = dioToPmReference[$(this).attr("pmdeletetarget")];
  console.log("delete PM" + target);
  _deletePM(target - 1);
  //_removePMSettings(target);
});

$("#btn-ha").on("click", () => {
  $('#btn-ha').buttonMarkup({ icon: "carat-" + ($('#hapanel').is(":visible") ? "d" : "u") });
  $('#hapanel').toggle();
});
$("#btn-wifi").on("click", () => {
  $('#btn-wifi').buttonMarkup({ icon: "carat-" + ($('#wifipanel').is(":visible") ? "d" : "u") });
  $('#wifipanel').toggle();
});
$("#btn-mqtt").on("click", () => {
  $('#btn-mqtt').buttonMarkup({ icon: "carat-" + ($('#mqttpanel').is(":visible") ? "d" : "u") });
  $('#mqttpanel').toggle();
});
function _downloadSettings(data, textStatus, jqXHR) {

  // var data = [
  //   { "dIO": 0, "name": "PAC", "nbTickByKW": 2000, "voltage": 230, "maxAmp": 16, "cumulative": 553, "ticks": 1 },
  //   { "dIO": 2, "name": "Garage", "nbTickByKW": 1000, "voltage": 240, "maxAmp": 16, "cumulative": 7542, "ticks": 120 }
  // ];
  // _onSuccessDownloadSettings(data);

  $.ajax({
    type: "GET",
    url: "./pm",
    success: function (data, textStatus, jqXHR) {
      console.log("get powermeters ok");
      // disable upload button
      $("#btn-upload").button('disable');

      // reset createPm dialog pm selector
      $("#createPMForm_dIO option[disabled]").prop("disabled", false);
      if (selectPmSelectInitialized) {
        $("select#createPMForm_dIO").selectmenu("refresh", true);
      }

      // clean pm list on main
      $("#powermeterslist").empty();

      // fill pm list on main
      isSettingsDirty = false;
      pmSettings = data;
      data.forEach(_appendNewPowermeterDisplay);
      $("#powermeterslist").collapsibleset('refresh');
    },
    error: function (data, textStatus, jqXHR) {
      //process error msg
      console.log("get powermeters KO");
    }
  });

};
// function _uploadSettings() {
//   $("#btn-upload").button('disable');
//   $.ajax({
//     type: "PUT",
//     url: "./pm",
//     data: JSON.stringify(pmSettings),
//     contentType: "application/json",
//     dataType: "json",
//     success: function (data, textStatus, jqXHR) {
//     },
//     //   error: function (data, textStatus, jqXHR) {
//     //     //process error msg
//     //     $.mobile.changePage("#landing");
//     //   }
//   });

// }
function _updatePMSettings(data) {
  let convertedData = {};
  Object.entries(data).forEach((entry) =>
    convertedData[entry[0]] = (entry[0] === "name") ? entry[1] : (entry[0] === "cumulative") ? parseFloat(entry[1]) : parseInt(entry[1]));
  pmSettings = pmSettings.map(element => (element.dIO === convertedData.dIO) ? convertedData : element);
  isSettingsDirty = true;
  $("#btn-upload").button('enable');
  _replacePowermeterDisplay(data);
}
function _isPMSettings(dio) {
  return pmSettings.reduce(
    (accumulator, currentValue) => (currentValue.dIO == dio) || accumulator,
    false,
  );
}

function _addPMSettings(data) {
  let convertedData = {};
  Object.entries(data).forEach((entry) =>
    convertedData[entry[0]] = (entry[0] === "name") ? entry[1] : (entry[0] === "cumulative") ? parseFloat(entry[1]) : parseInt(entry[1]));
  pmSettings.push(convertedData);
  $("#btn-upload").button('enable');
  isSettingsDirty = true;
  _appendNewPowermeterDisplay(convertedData);

}
function _deletePM(pmIndex) {
  $.ajax({
    type: "DELETE",
    url: "./pm/" + pmIndex,
    contentType: "application/json",
    success: function (data, textStatus, jqXHR) {
      const dio = pmReferenceToDio[pmIndex + 1];
      if (_isPMSettings(dio)) {
        _removePMSettings(dio);
      }
    },
    error: function (data, textStatus, jqXHR) {
      alert("failure");
      $.mobile.changePage("#landing");
    }
  }
  );
}

function _removePMSettings(dIO) {
  pmSettings = pmSettings.filter(element => element.dIO != dIO);
  isSettingsDirty = true;
  $("#btn-upload").button('enable');
  _removePowermeterDisplay(dIO);
}

jQuery.validator.addMethod(
  "regex",
  function (value, element, regexp) {
    if (regexp.constructor != RegExp)
      regexp = new RegExp(regexp);
    else if (regexp.global)
      regexp.lastIndex = 0;
    return this.optional(element) || regexp.test(value);
  }, "erreur expression reguliere"
);
function _buildPowermeterDisplay(element, index) {
  return '<h3> PM' + dioToPmReference[element.dIO] + ': <span id="name' + element.dIO + '">' + element.name + '</span><span class="ui-li-count"><span id="instant' + element.dIO + '">' + (element.ip !== undefined ? parseFloat(element.ip).toFixed(3) + " kW" : "-- kW") + '</span> | <span id="cumulative' + element.dIO + '">' + element.cumulative + '</span></span></h3>' +
    '<form>' +
    '<div class="ui-grid-a">' +
    '<div class="ui-block-a">' +
    '<div class="ui-field-contain">' +
    '<label>tick:</label>' +
    '<input type="text" id="ticks' + element.dIO + '" value="' + element.ticks + '" disabled="disabled" data-mini="true" >' +
    '</div>' +
    '</div>' +
    '<div class="ui-block-b">' +
    '<div class="ui-field-contain">' +
    '<label>ticks/kWh:</label>' +
    '<input type="text" id="nbticks' + element.dIO + '" value="' + element.nbTickByKW + '" disabled="disabled" data-mini="true" >' +
    '</div>' +
    '</div>' +
    '</div>' +
    '<div class="ui-grid-a">' +
    '<div class="ui-block-a">' +
    '<div class="ui-field-contain">' +
    '<label>voltage:</label>' +
    '<input type="text" id="voltage' + element.dIO + '" value="' + element.voltage + '" disabled="disabled" data-mini="true" >' +
    '</div>' +
    '</div>' +
    '<div class="ui-block-b">' +
    '<div class="ui-field-contain">' +
    '<label>maxAmp:</label>' +
    '<input type="text" id="maxamp' + element.dIO + '" value="' + element.maxAmp + '" disabled="disabled" data-mini="true" >' +
    '</div>' +
    '</div>' +
    '</div>' +
    '<div>' +
    '<a href="#" pmedittarget="' + element.dIO + '" class="ui-btn ui-shadow ui-corner-all ui-icon-edit ui-btn-icon-notext ui-btn-inline">Edit</a>' +
    '<a href="#" pmdeletetarget="' + element.dIO + '" class="ui-btn ui-shadow ui-corner-all ui-icon-delete ui-btn-icon-notext ui-btn-inline">Delete</a>' +
    '</div>' +
    '</form>';
}
function _removePowermeterDisplay(dIO) {
  $("div[dio=" + dIO + "]").remove();
  $("#powermeterslist").collapsibleset('refresh', true);
  $("#createPMForm_dIO option[value='" + dIO + "']").removeAttr("disabled", false);
  if (selectPmSelectInitialized) {
    $("select#createPMForm_dIO").selectmenu("refresh", true);
  }
}
function _replacePowermeterDisplay(element, index) {
  var item = $("div[dio=" + element.dIO + "]");
  var newItem = $('<div>')
    .attr({ 'data-role': 'collapsible', 'data-collapsed': 'true', 'dio': element.dIO })
    .html(_buildPowermeterDisplay(element));
  //$("div[dio=" + element.dIO + "]").html(_buildPowermeterDisplay(element));
  item.after(newItem);
  item.remove();
  $("#powermeterslist").collapsibleset('refresh');
}
function _appendNewPowermeterDisplay(element, index) {
  var newItem = $('<div>')
    .attr({ 'data-role': 'collapsible', 'data-collapsed': 'true', 'dio': element.dIO, 'data-collapsed-icon': 'carat-d', 'data-expanded-icon': 'carat-u' })
    .html(_buildPowermeterDisplay(element));

  // Sort by PM index
  var findNextItem = $("#powermeterslist").children("div[dio]").filter(
    function () {
      return dioToPmReference[$(this).attr("dio")] > dioToPmReference[element.dIO];
    });
  if (findNextItem.length != 0)
    $(findNextItem[0]).before(newItem);
  else
    $("#powermeterslist").append(newItem);

  // remove PM from option
  $("#createPMForm_dIO option[value='" + element.dIO + "']").prop("disabled", true);
  if (selectPmSelectInitialized) $("select#createPMForm_dIO").selectmenu("refresh", true);
  $("#powermeterslist").collapsibleset('refresh');
}
const dioToPmReference = [1, 9, 10, 8, 2, 3, 255, 255, 255, 255, 255, 255, 5, 6, 4, 7, 255];
const pmReferenceToDio = [255, /*PM1 D3*/0, /*PM2 D2*/4, /*PM3 D1*/5, /*PM4 D5*/14, /*PM5 D6*/12, /*PM6 D7*/13, /*PM7 D8*/15, /*PM8 D9*/3, /*PM9 D10*/1, /*PM10 D4*/2];

$("#landing").on("pageinit", function (event) {
  _downloadSettings();
})

$(document).ready(function () {
  var wsURI = ((window.location.protocol === "https:") ? "wss://" : "ws://") + window.location.host + "/pmb/ws";
  var ws = new WebSocket(wsURI);
  ws.onopen = function (evt) { console.log("WS:Connection open ..."); };
  ws.onmessage = function (evt) {
    var pmdEvent = JSON.parse(evt.data);
    console.log("WS:Received Message: " + evt.data);
    if (pmdEvent.type === "pmd") {
      const dio = pmReferenceToDio[pmdEvent.datas + 1];
      if (_isPMSettings(dio)) {
        _removePMSettings(dio);
      }
    }
    if ((pmdEvent.type === "pdu") && (pmdEvent.datas)) {
      pmdEvent.datas.forEach(function (element) {
        if (!_isPMSettings(element.dIO)) {
          _addPMSettings(element);
        } else {
          $("#cumulative" + element.dIO).html(element.cumulative);
          $("#ticks" + element.dIO).val(element.ticks);
          if (element.ip !== undefined) {
            $("#instant" + element.dIO).html(parseFloat(element.ip).toFixed(3) + " kW");
          }
        }
      })
      return;
    }
    // MQTT connection status
    if (pmdEvent.type === "mcs") {
      $("#mqttstatus").val(pmdEvent.datas ? "Connected" : "Disconnected");
      $("#mqttsumup").html(pmdEvent.datas ? "Connected" : "Disconnected");
      $("#mqttsumup").removeClass("sumupOK sumupKO").addClass(pmdEvent.datas ? "sumupOK" : "sumupKO");
      return;
    }
    // MQTT connection status
    if (pmdEvent.type === "ws") {
      $("#status").val(wifiStatusToString[pmdEvent.datas]);
      $("#wifisumup").html(wifiStatusToString[pmdEvent.datas]);
      $("#wifisumup").removeClass("sumupOK sumupKO").addClass((pmdEvent.datas == 3) ? "sumupOK" : "sumupKO");
      return;
    }
    if (pmdEvent.type === "wc") {
      if (pmdEvent.datas.ssid) $("#ssid").val(pmdEvent.datas.ssid);
      if (pmdEvent.datas.ip) $("#ip").val(pmdEvent.datas.ip);
      if (pmdEvent.datas.rssi) $("#rssi").val(pmdEvent.datas.rssi);
      if (pmdEvent.datas.host) $("#host").val(pmdEvent.datas.host);
      if (pmdEvent.datas.bssid) $("#bssid").val(pmdEvent.datas.bssid);
      if (pmdEvent.datas.channel) $("#channel").val(pmdEvent.datas.channel);
      if (pmdEvent.datas.status) {
        $("#status").val(wifiStatusToString[pmdEvent.datas.status]);
        $("#wifisumup").html(wifiStatusToString[pmdEvent.datas.status]);
        $("#wifisumup").removeClass("sumupOK sumupKO").addClass((pmdEvent.datas.status == 3) ? "sumupOK" : "sumupKO");
      }
      return;
    }
    // Scrutine data-vars responses and dispatch to DOM elements
    if (pmdEvent.type === "sc") {
      if (pmdEvent.datas) {
        $("[data-var]").each(function() {
          let varName = $(this).attr("data-var");
          if (varName === "MQTTURL_FULL") {
             // Exception handled cleanly: construct mqtt url
             let domain = pmdEvent.datas["MQTTDOMAIN"] || "";
             let port = pmdEvent.datas["MQTTPORT"] || "1883";
             $(this).val("mqtt://" + domain + ":" + port);
          } else if (pmdEvent.datas[varName] !== undefined) {
             let val = pmdEvent.datas[varName];
             if ($(this).is("input, select, textarea")) {
               $(this).val(val);
             } else {
               if (varName === "RELEASE") {
                 $(this).text(val.startsWith("v") ? val : "v" + val);
               } else {
                 $(this).text(val);
               }
             }
          }
        });
      }
      return;
    }
  };
  const wifiStatusToString = ["Idle", "No ssid avail", "Scan completed", "Connected", "Connect failed", "Connection lost", "Wrong password", "Disconnected"];

  ws.onopen = function (evt) { 
    console.log("WS:Connection open ..."); 
    // Ask for UI template variables implicitly
    let varsToReq = [];
    $("[data-var]").each(function() {
        let v = $(this).attr("data-var");
        if (v === "MQTTURL_FULL") {
            if (!varsToReq.includes("MQTTDOMAIN")) varsToReq.push("MQTTDOMAIN");
            if (!varsToReq.includes("MQTTPORT")) varsToReq.push("MQTTPORT");
        } else {
            if (!varsToReq.includes(v)) varsToReq.push(v);
        }
    });
    if (varsToReq.length > 0) {
        ws.send(JSON.stringify({
            "type": "req_vars",
            "vars": varsToReq
        }));
    }
  };
  ws.onerror = function (evt) { console.log("WS:WebSocket error : " + evt.data) };
});