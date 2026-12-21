(function () {
  "use strict";

  var params = new URLSearchParams(window.location.search);

  var topic = params.get("topic");
  if (topic) {
    var select = document.getElementById("topic");
    if (select) {
      for (var i = 0; i < select.options.length; i++) {
        if (select.options[i].value === topic) {
          select.selectedIndex = i;
          break;
        }
      }
    }
  }

  if (params.get("sent") === "1") {
    var sent = document.getElementById("request-sent");
    if (sent) {
      sent.hidden = false;
      sent.focus();
    }
  }

  if (params.get("error") === "1") {
    var error = document.getElementById("request-error");
    if (error) {
      error.hidden = false;
      error.focus();
    }
  }
})();
