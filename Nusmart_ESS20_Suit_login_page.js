/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/ui/serverWidget', 'N/runtime', 'N/config', 'N/file', 'N/url', 'N/log', 'N/search', 'N/redirect'], function (serverWidget, runtime, config, file, url, log, search, redirect) {

  async function onRequest(context) {
    try {
      if (context.request.method === 'GET') {
        var environmentType = runtime.envType;
        var EnvironmentType = environmentType === runtime.EnvType.PRODUCTION ? 'Production' : 'Sandbox';
        var EnvironmentTypeClass = environmentType === runtime.EnvType.PRODUCTION ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800';

        // Company Information
        var companyInfo = await config.load({ type: config.Type.COMPANY_INFORMATION });
        var companyLogoId = companyInfo.getValue('formlogo');
        var formsUrl = companyInfo.getValue('formsurl');
        var appUrl = companyInfo.getValue('appurl');
        var _companyname = companyInfo.getValue('companyname');
        log.debug({ title: '_companyname', details: _companyname });

        var companypref = await config.load({ type: config.Type.COMPANY_PREFERENCES });
        var passlength = companypref.getValue('MINPASSWORDLENGTH');
        log.error({ title: 'passlength-pref', details: passlength });
        // Initialize companyLogoUrl
        var companyLogoUrl = '#';

        try {
          if (_logValidation(companyLogoId)) {
            var logoFile = await file.load({ id: companyLogoId });
            companyLogoUrl = formsUrl.concat(logoFile.url);
          }
        } catch (e) {
          log.error({ title: 'Error loading company logo', details: e.message });
        }

        // URLs
        var LoginUrl = await url.resolveScript({
          scriptId: 'customscript_nusmart_ess20_suit_login',
          deploymentId: 'customdeploy_nusmart_ess20_suit_login',
          returnExternalUrl: true
        });
        log.debug("LoginUrl", LoginUrl)
        var LoginbackgroundImg = await GetLoginBackgroundImg(appUrl);
        var UrlDataExchange = await GetExchngNetUrl(appUrl);

        var MiddlewareUrl = await url.resolveScript({
          scriptId: 'customscript_nusmart_ess20_suit_ns_mid',
          deploymentId: 'customdeploy__nusmart_ess20_suit_ns_mid',
          returnExternalUrl: true
        });
        log.debug("MiddlewareUrl", MiddlewareUrl)

        // Generate the login page UI HTML
        var loginPageHtml = generateLoginPageUI(companyLogoUrl, _companyname, EnvironmentTypeClass, environmentType, LoginbackgroundImg, UrlDataExchange, MiddlewareUrl, LoginUrl, passlength);

        context.response.write(loginPageHtml);
      }
      else {
        var paramObj = new Array();
        paramObj['F'] = 'T';
        paramObj['v'] = 'f';
        redirect.toSuitelet({
          scriptId: 'customscript_lm_login_page',
          deploymentId: 'customdeploy_lm_login_page',
          isExternal: true,
          parameters: paramObj
        });
      }

    } catch (e) {
      log.error({ title: 'Error in onRequest', details: e.message });
      context.response.write('An error occurred: ' + e.message);
    }
  }

  // Function to generate the login page UI HTML
  function generateLoginPageUI(companyLogoUrl, companyName, environmentTypeClass, environmentType, loginBackgroundImg, urlDataExchange, middlewareUrl, loginUrl, passlength) {
    var printString = '<!DOCTYPE html>';
    printString += '<html lang="en">';
    printString += '<head>';
    printString += '<title>NuSmart | Log In</title>';
    printString += '<meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate max-age=0" >';
    printString += '<meta http-equiv="Pragma" content="no-cache">';
    printString += '<meta http-equiv="Expires" content="0">';
    printString += '<meta content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" name="viewport">';
    printString += '<meta charset="UTF-8">';
    printString += '<meta name="referrer" content="no-referrer" />';
    printString += '<meta name="apple-mobile-web-app-capable" content="yes" />';
    printString += '<meta name="apple-touch-fullscreen" content="yes" />';
    printString += '<meta http-equiv="X-UA-Compatible" content="IE=edge">';
    printString += '<link rel="icon" href="' + companyLogoUrl + '" type="image/icon">';
    printString += '<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>';
    printString += '<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap" rel="stylesheet"/>';
    printString += '<link href="https://fonts.googleapis.com/icon?family=Material+Icons" rel="stylesheet"/>';
    printString += '<script>';
    printString += '  tailwind.config = {';
    printString += '    theme: {';
    printString += '      extend: {';
    printString += '        screens: {';
    printString += '          "mobile": "576px",';
    printString += '          "tablet": "576px",';
    printString += '          "sm-laptop": "768px",';
    printString += '          "laptop": "1024px",';
    printString += '          "lg-screen": "1440px",';
    printString += '        }';
    printString += '      }';
    printString += '    }';
    printString += '  }';
    printString += '</script>';
    printString += '<style>';
    printString += '  body { font-family: "Outfit", sans-serif; background-color: #f0f4f8; overflow-x: hidden; }';
    printString += '  .bg-mesh { background: linear-gradient(135deg, #f0f4f8 0%, #e2e8f0 100%); position: relative; }';
    printString += '  .bg-mesh::before { content: ""; position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: radial-gradient(circle at 100% 0%, rgba(37, 99, 235, 0.08) 0%, transparent 50%), radial-gradient(circle at 0% 100%, rgba(16, 185, 129, 0.08) 0%, transparent 50%); pointer-events: none; }';
    printString += '  .login-card { animation: slideUp 0.8s cubic-bezier(0.16, 1, 0.3, 1); }';
    printString += '  @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }';
    printString += '  @media (max-width: 575px) { .responsive-padding { padding: 1.5rem; } .logo-container { flex-direction: column; gap: 1rem; } .container-max { max-width: 100%; } }';
    printString += '  @media (min-width: 576px) and (max-width: 767px) { .responsive-padding { padding: 2.5rem; } .container-max { max-width: 90%; } }';
    printString += '  @media (min-width: 768px) and (max-width: 1023px) { .responsive-padding { padding: 3rem; } .container-max { max-width: 85%; } }';
    printString += '  @media (min-width: 1024px) and (max-width: 1439px) { .responsive-padding { padding: 4rem; } .container-max { max-width: 1024px; } }';
    printString += '  @media (min-width: 1440px) { .responsive-padding { padding: 5rem; } .container-max { max-width: 1440px; } }';
    printString += '</style>';
    printString += ' <script>';
    printString += '  tailwind.config = {';
    printString += '    theme: {';
    printString += '      extend: {';
    printString += '        screens: {';
    printString += '          "mobile": "576px",';
    printString += '          "tablet": "576px",';
    printString += '          "sm-laptop": "768px",';
    printString += '          "laptop": "1024px",';
    printString += '          "lg-screen": "1440px",';
    printString += '        }';
    printString += '      }';
    printString += '    }';
    printString += '  };';
    printString += ' </script>';
    printString += '</head>';
    printString += '<body class="min-h-screen flex items-center justify-center p-4 bg-mesh">';
    printString += '  <div class="container-max w-full flex flex-col md:flex-row bg-white rounded-[2rem] shadow-2xl overflow-hidden login-card">';
    printString += '    <div class="w-full md:w-1/2 lg:w-5/12 responsive-padding flex flex-col justify-center bg-white">';
    printString += '      <div class="mb-10 text-center">';
    printString += '        <div class="flex items-center justify-between gap-6 mb-10 logo-container">';
    printString += '          <img src="' + companyLogoUrl + '" alt="' + companyName + '" class="h-10 object-contain" />';
    printString += '          <img src="https://www.nuvistastech.com/wp-content/uploads/2021/01/NuSmart-Logo-2.png" alt="NuSmart Logo" class="h-10 object-contain" />';
    printString += '        </div>';
    printString += '        <div class="flex flex-col items-center space-y-2">';
    printString += '          <span class="material-icons text-blue-600 text-4xl mb-2">lock</span>';
    printString += '          <h1 class="text-3xl font-extrabold text-gray-900 tracking-tight">Welcome to NuSmart</h1>';
    printString += '          <p class="text-gray-500 font-medium italic">Login to your HRMS account</p>';
    printString += '        </div>';
    printString += '        <div class="mt-4 flex justify-center">';
    printString += '          <span class="' + environmentTypeClass + ' text-[10px] uppercase tracking-wider font-bold px-3 py-1 rounded-full shadow-sm">' + environmentType + '</span>';
    printString += '        </div>';
    printString += '      </div>';
    printString += '      <form id="loginForm" class="space-y-6 w-full max-w-md mx-auto">';
    printString += '        <div class="space-y-4">';
    printString += '          <div class="input-group">';
    printString += '            <label for="email" class="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5 ml-1">Email Address</label>';
    printString += '            <div class="relative group">';
    printString += '              <span class="material-icons absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition-colors">email</span>';
    printString += '              <input type="email" id="email" name="email" placeholder="name@company.com" required class="w-full pl-12 pr-4 py-3.5 bg-gray-50 border-0 ring-1 ring-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all outline-none" />';
    printString += '            </div>';
    printString += '          </div>';
    printString += '          <div class="input-group">';
    printString += '            <label for="password" class="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5 ml-1">Password</label>';
    printString += '            <div class="relative group">';
    printString += '              <span class="material-icons absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition-colors">lock</span>';
    printString += '              <input type="password" id="password" name="password" placeholder="••••••••" required class="w-full pl-12 pr-4 py-3.5 bg-gray-50 border-0 ring-1 ring-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all outline-none" />';
    printString += '            </div>';
    printString += '          </div>';
    printString += '        </div>';
    printString += '        <div class="flex items-center justify-between text-sm">';
    printString += '          <label class="flex items-center cursor-pointer group" for="remember">';
    printString += '            <input type="checkbox" id="remember" class="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 transition-all" />';
    printString += '            <span class="ml-2 text-gray-600 group-hover:text-gray-900 transition-colors">Remember me</span>';
    printString += '          </label>';
    printString += '          <a class="font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer transition-all" onclick="togglePopup(true, \'forgot-password\')">Forgot password?</a>';
    printString += '        </div>';
    printString += '        <button type="button" id="btnLogin" data-bind="click : LoginCredential" class="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-blue-200 hover:bg-blue-700 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 flex items-center justify-center gap-2">';
    printString += '          <span>Sign In</span>';
    printString += '          <span class="material-icons text-sm">arrow_forward</span>';
    printString += '        </button>';
    printString += '      </form>';
    printString += '    </div>';
    printString += '    <div class="hidden md:flex md:w-1/2 lg:w-7/12 bg-blue-50 items-center justify-center relative overflow-hidden">';
    printString += '      <img src="' + loginBackgroundImg + '" alt="Login Background" class="absolute inset-0 object-cover h-full w-full opacity-90 scale-105" />';
    printString += '      <div class="absolute inset-0 bg-gradient-to-tr from-blue-900/40 to-transparent"></div>';
    printString += '      <div class="relative z-10 p-12 text-white max-w-lg">';
    printString += '        <h2 class="text-4xl font-bold mb-4 drop-shadow-lg">Secure Employee Access</h2>';
    printString += '        <p class="text-lg text-blue-50 opacity-90 drop-shadow-md">The designated login portal for employees to manage their details easily.</p>';
    printString += '      </div>';
    printString += '    </div>';
    printString += '  </div>';

    // Modals
    // Forgot Password Popup
    printString += '<div id="forgot-password-popup" class="fixed inset-0 bg-black/60 backdrop-blur-sm items-center justify-center z-50 hidden transition-all duration-300" style="display:none;">';
    printString += '  <div class="bg-white rounded-3xl p-8 w-full max-w-md mx-4 shadow-2xl relative">';
    printString += '    <button class="absolute top-5 right-5 text-gray-400 hover:text-gray-600 transition-colors" onclick="togglePopup(false, \'forgot-password\')">';
    printString += '      <span class="material-icons">close</span>';
    printString += '    </button>';
    printString += '    <div class="text-center mb-6">';
    printString += '      <div class="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4">';
    printString += '        <span class="material-icons text-3xl">lock_reset</span>';
    printString += '      </div>';
    printString += '      <h2 class="text-2xl font-bold text-gray-900">Reset Password</h2>';
    printString += '      <p class="text-gray-500 mt-2 text-sm">Enter your email and we will send instructions.</p>';
    printString += '    </div>';
    printString += '    <div class="space-y-4">';
    printString += '      <input type="email" id="emailForPass" placeholder="Email address" class="w-full bg-gray-50 border-0 ring-1 ring-gray-200 rounded-2xl px-4 py-3.5 focus:ring-2 focus:ring-blue-500 outline-none" />';
    printString += '      <div id="forgot-password-alert" class="hidden p-4 rounded-2xl text-sm font-medium"></div>';
    printString += '      <button id="btnForgetpassword" data-bind="click: ForgetpasswordLogin" class="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold hover:bg-blue-700 shadow-lg transition-all">Send Email</button>';
    printString += '    </div>';
    printString += '  </div>';
    printString += '</div>';

    // Password Expired Popup
    printString += '<div id="password-expired-popup" class="fixed inset-0 bg-black/60 backdrop-blur-sm items-center justify-center z-50 hidden transition-all duration-300" style="display:none;">';
    printString += '  <div class="bg-white rounded-3xl p-8 w-full max-w-md mx-4 shadow-2xl relative">';
    printString += '    <button class="absolute top-5 right-5 text-gray-400 hover:text-gray-600 transition-colors" onclick="togglePopup(false, \'password-expired\')">';
    printString += '      <span class="material-icons">close</span>';
    printString += '    </button>';
    printString += '    <div class="text-center mb-6">';
    printString += '      <h2 class="text-2xl font-bold text-gray-900">Password Expired</h2>';
    printString += '      <p class="text-gray-500 mt-2 text-sm">Please update your password.</p>';
    printString += '    </div>';
    printString += '    <form class="space-y-4" id="reset-password-form" onsubmit="return false;">';
    printString += '      <input class="w-full px-4 py-3.5 bg-gray-50 border-0 ring-1 ring-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none" id="new-password" name="new-password" placeholder="New Password" required type="password"/>';
    printString += '      <input class="w-full px-4 py-3.5 bg-gray-50 border-0 ring-1 ring-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none" id="confirm-password" name="confirm-password" placeholder="Confirm Password" required type="password"/>';
    printString += '      <button class="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold shadow-lg hover:bg-blue-700 transition" type="submit" id="reset-password-button" onclick="validatedata(event)">Update Password</button>';
    printString += '    </form>';
    printString += '  </div>';
    printString += '</div>';

    printString += '<script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>';
    printString += '<script src="https://ajax.googleapis.com/ajax/libs/jquery/2.1.1/jquery.min.js"></script>';
    printString += '<script src="https://cdnjs.cloudflare.com/ajax/libs/toastr.js/2.1.2/toastr.min.js"></script>';
    printString += '<script src="https://cdnjs.cloudflare.com/ajax/libs/knockout/2.2.1/knockout-min.js"></script>';
    printString += '<script src="' + urlDataExchange + '"></script>';
    printString += '<script src="' + middlewareUrl + '"></script>';
    printString += '<script type="text/javascript">';
    printString += 'sessionStorage.clear();';
    printString += 'sessionStorage.setItem("MiddlewareUrl","' + middlewareUrl + '");';
    printString += 'sessionStorage.setItem("LoginUrl","' + loginUrl + '");';
    printString += 'sessionStorage.setItem("loginAttempts_",1);';
    printString += 'var rememberedEmail = localStorage.getItem("rememberedEmail");';
    printString += 'if (rememberedEmail) {';
    printString += '  document.getElementById("email").value = rememberedEmail;';
    printString += '  document.getElementById("remember").checked = true;';
    printString += '}';
    printString += 'function DisplayLoadingDiv() {var loading = $(".loading"); loading.show();}';
    printString += 'function HideLoadingDiv() {var loading = $(".loading"); loading.hide();}';
    printString += 'var passlength = ' + passlength + ';';
    printString += 'var viewModel;';
    printString += 'function showError(message) {';
    printString += '  if (message == 90 || !message || message.trim() === "") {';
    printString += '    return;';
    printString += '  }';
    printString += '  Swal.fire({';
    printString += '    icon: "error",';
    printString += '    title: "Error",';
    printString += '    text: message,';
    printString += '    confirmButtonText: "OK",';
    printString += '    allowOutsideClick: false,';
    printString += '    allowEscapeKey: false,';
    printString += '    allowEnterKey: true,';
    printString += '  });';
    printString += '}';
    printString += 'function togglePopup(show, popupId) {';
    printString += '  var popup = document.getElementById(popupId + "-popup");';
    printString += '  if (popup) {';
    printString += '    if(show) {';
    printString += '      popup.classList.remove("hidden");';
    printString += '      popup.style.display = "flex";';
    printString += '    } else {';
    printString += '      popup.classList.add("hidden");';
    printString += '      popup.style.display = "none";';
    printString += '    }';
    printString += '  }';
    printString += '}';
    printString += 'function ViewModel() {';
    printString += 'var self = this;';
    printString += 'self.companyname = ko.observable();';
    printString += 'self.LoginUrl = ko.observable();';
    printString += 'self.LogoUrl = ko.observable();';
    printString += 'self.title= ko.observable();';
    printString += 'self.EnvironmentType = ko.observable();';
    printString += 'self.EnvironmentTypeClass = ko.observable();';
    printString += 'document.getElementById("email").addEventListener("keyup", function(event) { event.preventDefault(); if (event.keyCode === 13) { document.getElementById("btnLogin").click(); } });';
    printString += 'document.getElementById("password").addEventListener("keyup", function(event) { event.preventDefault(); if (event.keyCode === 13) { document.getElementById("btnLogin").click(); } });';
    printString += 'document.getElementById("emailForPass").addEventListener("keyup", function(event) { event.preventDefault(); if (event.keyCode === 13) { document.getElementById("btnForgetpassword").click(); } });';
    printString += 'var idelElem = document.getElementById("idel"); if (idelElem) { idelElem.addEventListener("click", function() { $("#idForgetpassword").hide(); $("#loginbox").show(); }); }';
    printString += 'var idfpElem = document.getElementById("idfp"); if (idfpElem) { idfpElem.addEventListener("click", function() { $("#idForgetpassword").show(); $("#loginbox").hide(); }); }';
    printString += 'self.ForgetpasswordLogin = function () {';
    printString += 'var emailForPass = String($("#emailForPass").val() || "").trim();';
    printString += 'DisplayLoadingDiv();';
    printString += 'var alertBox = $("#forgot-password-alert");';
    printString += 'alertBox.hide();';
    printString += 'if(!_logValidation(emailForPass)){';
    printString += 'alertBox.text("Please enter a valid Email address").show();';
    printString += 'HideLoadingDiv();';
    printString += '$("#emailForPass").focus();';
    printString += 'return false;';
    printString += '}';
    printString += 'else if (_logValidation(emailForPass)) {';
    printString += 'self.LoadViaAjax({';
    printString += 'command: "LoginCredential",';
    printString += 'email: emailForPass,';
    printString += 'getforpass: "ForgetpasswordLogin",';
    printString += 'record: {}';
    printString += '},';
    printString += 'function (result) {';
    printString += 'var successMessages = [];';
    printString += 'var failedMessages = [];';
    printString += 'if(result.data.success){';
    printString += 'for(var i in result.data.success) { successMessages.push(result.data.success[i].message); }';
    printString += '}';
    printString += 'if(result.data.failed){';
    printString += 'for(var i in result.data.failed) { failedMessages.push(result.data.failed[i].message); }';
    printString += '}';
    printString += 'if(successMessages.length > 0){';
    printString += 'alertBox.removeClass("border-red-500 text-red-700").addClass("border-green-500 text-green-700");';
    printString += 'alertBox.html(successMessages.join("<br>")).show();';
    printString += '} else if(failedMessages.length > 0){';
    printString += 'alertBox.removeClass("border-green-500 text-green-700").addClass("border-red-500 text-red-700");';
    printString += 'alertBox.html(failedMessages.join("<br>")).show();';
    printString += '}';
    printString += 'HideLoadingDiv(); $("#emailForPass").val("").trim(); $("#emailForPass").focus();';
    printString += '});';
    printString += '}';
    printString += '};';
    printString += 'self.SSOLogin = function () {';
    printString += '$("#email").val("employeex@ravi.com");';
    printString += '$("#password").val("Netsuite@123");';
    printString += 'self.LoginCredential();';
    printString += '};';
    printString += 'self.LoginCredential = function () {';
    printString += 'var email = String($("#email").val() || "").trim();';
    printString += 'var password = $("#password").val();';
    printString += 'DisplayLoadingDiv();';
    printString += 'if(!_logValidation(email)){';
    printString += 'showError("Please enter a valid Email address ");';
    printString += 'HideLoadingDiv();';
    printString += '$("#email").focus();';
    printString += 'return false;';
    printString += '}';
    printString += 'else if(!_logValidation(password)){';
    printString += 'showError("Please enter a valid Password");';
    printString += 'HideLoadingDiv();';
    printString += '$("#password").focus();';
    printString += 'return false;';
    printString += '}';
    printString += 'else if(password.length < passlength){';
    printString += 'showError("Password must be at least " + passlength + " characters long");';
    printString += 'HideLoadingDiv();';
    printString += '$("#password").focus();';
    printString += 'return false;';
    printString += '}';
    printString += 'else if (_logValidation(email) && _logValidation(password) && password.length >= passlength) {';
    printString += 'var attemts = parseInt(sessionStorage.getItem("loginAttempts_") || 1);';
    printString += 'self.LoadViaAjax({';
    printString += 'command: "LoginCredential",';
    printString += 'email: email,';
    printString += 'password: password,';
    printString += 'loginblock: attemts,';
    printString += 'record: {}';
    printString += '},';
    printString += 'function (result) {';
    printString += 'for(var i in result.data.success) { ';
    printString += 'sessionStorage.setItem("userId",result.data.userId);';
    printString += 'sessionStorage.setItem("companyid",result.data.companyid);';
    printString += 'sessionStorage.setItem("formsurl",result.data.formsurl);';
    printString += 'sessionStorage.setItem("companyname",result.data.companyname);';
    printString += 'sessionStorage.setItem("LogoUrl",result.data.LogoUrl);';
    printString += 'sessionStorage.setItem("LoginUrl",result.data.LoginUrl);';
    printString += 'sessionStorage.setItem("imageURL",result.data.imageURL);';
    printString += 'sessionStorage.setItem("Url",result.data.Url);';
    printString += 'sessionStorage.setItem("MiddlewareUrl",result.data.MiddlewareUrl);';
    printString += 'sessionStorage.setItem("key",result.data.key);';
    printString += 'sessionStorage.setItem("NewURl",result.data.NewURl);';
    printString += 'if (document.getElementById("remember").checked) {';
    printString += '  localStorage.setItem("rememberedEmail", email);';
    printString += '} else {';
    printString += '  localStorage.removeItem("rememberedEmail");';
    printString += '}';
    printString += 'Swal.fire({';
    printString += '  icon: "success",';
    printString += '  title: "Welcome to Nusmart",';
    printString += '  text: "Login successful!",';
    printString += '  timer: 1500,';
    printString += '  showConfirmButton: false';
    printString += '}).then(() => {';
    printString += '  window.location.href = result.data.DashUrl;';
    printString += '});';
    printString += 'return true;}';
    printString += 'for(var i in result.data.failed) { ';
    printString += 'if(parseInt(result.data.failed[i].exppass)==90){';
    printString += 'Swal.fire({';
    printString += 'title: "Password Expired",';
    printString += 'text: "Your password has expired. Please reset it!",';
    printString += 'icon: "warning",';
    printString += 'confirmButtonText: "Reset Now",';
    printString += 'allowOutsideClick: false';
    printString += '}).then((result) => {';
    printString += 'if (result.isConfirmed) {';
    // forgot-password-popup password-expired-popup
    printString += '$("#forgot-password-popup").show();';
    printString += '$("#loginbox").hide();';
    printString += '}';
    printString += '});';
    printString += '}';
    printString += '}';
    printString += 'var currentattempts = parseInt(sessionStorage.getItem("loginAttempts_")||0);';
    printString += 'if(_logValidation(currentattempts)&& currentattempts >= 5){';
    printString += 'for(var i in result.data.failed) { ';
    printString += 'showError(result.data.failed[i].message);';
    printString += 'var incpassattemp = currentattempts + (parseInt(result.data.failed[i].attempts));';
    printString += 'sessionStorage.setItem("loginAttempts_", incpassattemp.toString());';
    printString += '}';
    printString += 'HideLoadingDiv();';
    printString += 'return true;';
    printString += '}';
    printString += 'if(currentattempts <= 5){';
    printString += 'for(var i in result.data.failed) { ';
    printString += 'showError(result.data.failed[i].message);';
    printString += 'var incpassattemp = currentattempts + (parseInt(result.data.failed[i].attempts));';
    printString += 'sessionStorage.setItem("loginAttempts_", incpassattemp.toString());';
    printString += '}';
    printString += 'HideLoadingDiv();';
    printString += 'return true;';
    printString += '}';
    printString += '});';
    printString += '}';
    printString += '}';
    printString += '};';
    printString += 'function _logValidation(value) {';
    printString += 'if (value != null && value != "" && value != undefined && value != "NaN") {';
    printString += 'return true;';
    printString += '} else {';
    printString += 'return false;';
    printString += '}';
    printString += '}';
    printString += '';
    printString += '// Add password validation for reset password form';
    printString += 'function validatedata(event) {';
    printString += '  event.preventDefault();';
    printString += '  var newPassword = $("#new-password").val();';
    printString += '  var confirmPassword = $("#confirm-password").val();';
    printString += '  var errorMessages = [];';
    printString += '  if (newPassword.length < 8) {';
    printString += '    errorMessages.push("Password must be at least 8 characters long.");';
    printString += '  }';
    printString += '  if (!/[A-Z]/.test(newPassword)) {';
    printString += '    errorMessages.push("Password must contain at least one uppercase letter.");';
    printString += '  }';
    printString += '  if (!/[a-z]/.test(newPassword)) {';
    printString += '    errorMessages.push("Password must contain at least one lowercase letter.");';
    printString += '  }';
    printString += '  if (!/[0-9]/.test(newPassword)) {';
    printString += '    errorMessages.push("Password must contain at least one number.");';
    printString += '  }';
    printString += '  if (!/[!@#$%^&*]/.test(newPassword)) {';
    printString += '    errorMessages.push("Password must contain at least one special character (!@#$%^&*).");';
    printString += '  }';
    printString += '  if (newPassword !== confirmPassword) {';
    printString += '    errorMessages.push("New Password and Confirm Password do not match.");';
    printString += '  }';
    printString += '  if (errorMessages.length > 0) {';
    printString += '    Swal.fire({';
    printString += '      icon: "error",';
    printString += '      title: "Invalid Password",';
    printString += '      html: errorMessages.join("<br>"),';
    printString += '      confirmButtonText: "OK"';
    printString += '    });';
    printString += '    return false;';
    printString += '  } else {';
    printString += '    alert("ok-Pass");';
    printString += '  }';
    printString += '}';
    printString += '</script>';
    printString += '</head>';
    printString += '<body class="hold-transition divsroll bg-pink-50">';
    printString += '<div class="modalss loading fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" id="MyDivId" style="display:none;">';
    printString += '<div class="bg-white rounded-lg p-6 flex items-center space-x-4">';
    printString += '<div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>';
    printString += '<span class="text-gray-700">Loading...</span>';
    printString += '</div>';
    printString += '</div>';
    printString += '<div class="login-box">';
    printString += '<div class="login-logo" style="background: white;border-top: 0px solid #0036a5;box-shadow: 10px 10px 5px 0px rgba(55, 57, 121, 0.75);webkit-box-shadow:10px 10px 5px 0px rgba(55, 57, 121, 0.75);">';
    printString += '</div>';

    printString += '<script>';
    printString += '$(window).on("load",function(){';
    printString += 'ViewModel.prototype = new BaseViewModel();';
    printString += 'viewModel = new ViewModel();';
    printString += 'ko.applyBindings(viewModel);';
    printString += 'viewModel.AjaxLoading(false);';
    printString += 'HideLoadingDiv();';
    printString += '});';
    printString += '$(document).ajaxStart(function() { DisplayLoadingDiv(); });';
    printString += '$(document).ajaxStop(function() { HideLoadingDiv(); });';
    printString += '</script>';
    printString += '</body>';
    printString += '</html>';
    return printString;
  }

  // Validate logo
  function _logValidation(value) {
    return value && value.trim() !== '';
  }

  // Get Exchange Net URL
  async function GetExchngNetUrl(formsUrl) {
    var JsName = 'Nusmart_ESS20_Lib_Ns_Connection.js';
    var Url = '#';

    try {
      var searchResult = search.create({
        type: 'file',
        filters: [
          ['name', 'is', JsName]
        ],
        columns: [
          search.createColumn({ name: 'internalid' }),
          search.createColumn({ name: 'name' })
        ]
      }).run().getRange({ start: 0, end: 1 });

      if (searchResult && searchResult.length > 0) {
        var fileId = searchResult[0].getValue('internalid');
        var fileObj = await file.load({ id: fileId });
        Url = formsUrl + fileObj.url;
      }
    } catch (e) {
      log.error({ title: 'Error in GetExchngNetUrl', details: e.message });
    }

    return Url;
  }

  // Get Login Background Image
  async function GetLoginBackgroundImg(formsUrl) {
    var JsName = 'ESS_V2_Loginpage.png';
    var Url = '#';

    try {
      var searchResult = search.create({
        type: 'file',
        filters: [
          ['name', 'is', JsName]
        ],
        columns: [
          search.createColumn({ name: 'internalid' }),
          search.createColumn({ name: 'name' })
        ]
      }).run().getRange({ start: 0, end: 1 });

      if (searchResult && searchResult.length > 0) {
        var fileId = searchResult[0].getValue('internalid');
        var fileObj = await file.load({ id: fileId });
        Url = formsUrl + fileObj.url;
      }
    } catch (e) {
      log.error({ title: 'Error in GetLoginBackgroundImg', details: e.message });
    }

    return Url;
  }

  return {
    onRequest: onRequest
  };
});
