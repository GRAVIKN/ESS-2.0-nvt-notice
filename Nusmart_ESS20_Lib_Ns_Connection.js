/**
 * Module Description
 *
 * Version    Date            Author           Remarks
 * 2.00       13-Nov-2024     RK              Initial Version
 * 2.10       07-Jan-2026     AI Assistant    Refactoring: Security, Logic, and Code Quality Improvements
 *
 */

/**
 * The recordType (internal id) corresponds to the "Applied To" record in your script deployment.
 * @appliedtorecord recordType
 *
 * @param {String} type Access mode: create, copy, edit
 * @returns {Void}
 *
 * This suitelet maintains handlers for Ajax and toastr for HTML pages.
 */

const CONFIG = {
    TIMEOUT_DURATION: 30 * 60 * 1000,
    TOAST_POSITION: 'toast-top-full-width',
    NETSUITE_SCRIPT_URL: 'https://3579395-sb1.extforms.netsuite.com/app/site/hosting/scriptlet.nl?script=1781&deploy=1&compid=3579395_SB1&ns-at=AAEJ7tMQgI4r3RoqQar56-uKy4VfTUeO9eJAQH8bw8hPp8QeyRg&flag=lg',
    // Note: The above URL contains specific tokens (ns-at) and IDs. 
    // Ideally, these should be dynamically injected or retrieved from a secure config if possible.
};

// Initialize libraries
if (typeof toastr !== 'undefined') {
    toastr.options.positionClass = CONFIG.TOAST_POSITION;
}

$.ajaxSetup({
    type: 'POST',
    headers: {
        "cache-control": "no-cache"
    }
});

/**
 * Safely evaluates a mathematical expression string.
 * Replaces the dangerous eval() function.
 * @param {string} expression 
 * @returns {number|string}
 */
function safeCalculate(expression) {
    if (!expression) return '';
    try {
        // Remove any non-math characters for security
        if (/[^0-9+\-*/.()\s]/.test(expression)) {
            console.error("Invalid characters in expression");
            return "Error";
        }
        // Use Function as a safer alternative to eval for restricted global scope access, 
        // though strictly limiting input characters is the primary defense here.
        return new Function('return ' + expression)();
    } catch (e) {
        console.error("Calculation Error: ", e);
        return "Error";
    }
}

function CalcViewModel() {
    const self = this;

    self.Value = ko.observable(0);
    self.Display = ko.observable('0');
    self.OpPressed = false;

    self.Done = function () {
        if (self.Display() == '' || isNaN(self.Display()))
            self.Value('');
        else
            self.Value(parseFloat(self.Display()));
    };

    self.ExpressionParts = ko.observableArray([]);
    self.Expression = ko.computed(function () {
        var parts = self.ExpressionParts();
        return parts.join(' ');
    });

    self.NumPress = function (d, e) {
        if (self.OpPressed || self.Display() == '0')
            self.Display('');
        self.Display(self.Display() + e.target.value);
        self.OpPressed = false;
    };

    self.OpPress = function (d, e) {
        const expPartsLength = self.ExpressionParts().length;
        const val = e.target.value;

        if (val == 'CE') {
            self.Display('0');
        } else if (val == 'C') {
            self.ExpressionParts([]);
            self.Display('');
        } else if (val == '=') {
            if (expPartsLength > 0) {
                self.ExpressionParts.push(self.Display());
                self.Display(safeCalculate(self.Expression()));
                self.ExpressionParts([]);
                self.OpPressed = true;
            }
        } else {
            if (self.OpPressed && expPartsLength > 0) {
                self.ExpressionParts.pop();
                self.ExpressionParts.push(val);
            } else {
                self.ExpressionParts.push(self.Display());
                self.Display(safeCalculate(self.Expression()));
                self.ExpressionParts.push(val);
            }
            self.OpPressed = true;
        }
    };

    self.Init = function (value) {
        self.Value = value;
        self.Display(self.Value() || '0');
        self.ExpressionParts([]);
        self.Operator = '';
        self.OpPressed = true;
    };
};

/**
 * BaseViewModel for handling common functionality across pages.
 */
function BaseViewModel() {
    const self = this;

    self.AjaxLoading = ko.observable(false);
    self.DateFormat = 'MM/DD/YYYY';
    self.DoNotBlockUi = ko.observable(false);
    self.Calc = new CalcViewModel();
    self.CurrentView = ko.observable();
    self.Error = function (msg) {
        if (msg) {
            toastr.error(msg);
            console.log(msg);
        }
        if (self.LastFocus) {
            self.FocusAndSelect(self.LastFocus);
        }
    };
    self.Features = ko.observable();
    self.ScriptValues = ko.observable();
    self.HardError = ko.observable('');
    self.Message = function (msg) {
        if (msg) {
            toastr.options = {
                "positionClass": CONFIG.TOAST_POSITION
            };
            toastr.success(msg);
            console.log(msg);
        }
    };

    const MiddlewareUrl = sessionStorage.getItem('MiddlewareUrl');
    self.RESTletURL = MiddlewareUrl;
    self.Title = ko.observable('');
    self.FunctionName = '';
    self.StartTime = '';
    self.LastFocus = '';

    // Behaviors
    self.Back = function (toView) {
        if (toView && typeof toView == 'string') {
            self.AjaxLoading(true);
            const sub = self.CurrentView.subscribe(function (newVal) {
                if (newVal == toView) {
                    self.AjaxLoading(false);
                    sub.dispose();
                } else {
                    self.Back();
                }
            });
            self.Back();
        } else {
            window.history.back();
        }
    };

    self._pendingResponseCount = 0;

    // Centralized AJAX handler logic
    self._handleAjaxResponse = function (jqXHR, textStatus, errorThrown, onError) {
        console.error("AJAX Error: ", jqXHR, textStatus, errorThrown);

        let msg = '';
        if (jqXHR.status == '401' || jqXHR.status == '206') msg = "Status: " + jqXHR.status;
        else if (jqXHR.status == "201") msg = 'Error : ' + jqXHR.status + '\nServer error.';
        else if (jqXHR.status == "500") msg = 'Internal Server Error [500].';
        else if (errorThrown === 'timeout') msg = 'Error : ' + jqXHR.status + '\nRequest timeout.';
        else if (jqXHR.status == "408") msg = 'Requested Time Out';
        else if (jqXHR.status == "429") msg = 'Too Many Requests';
        else msg = "Error: " + textStatus + " : " + errorThrown;

        if (msg) alert(msg);

        self._pendingResponseCount--;
        if (self._pendingResponseCount <= 0) {
            self._pendingResponseCount = 0;
            self.AjaxLoading(false);
        }

        if (onError) onError(textStatus);
    };

    self.LoadViaAjax = function (data, onSuccess, onError, type, blockWhileLoading) {
        // Populate session data
        ['userId', 'formsurl', 'companyid', 'companyname', 'LogoUrl', 'LoginUrl', 'imageURL', 'key'].forEach(key => {
            data[key] = sessionStorage.getItem(key) || '';
        });

        const startTime = new Date().getTime();
        type = type ? type : 'POST';

        self._pendingResponseCount++;
        if (blockWhileLoading != null && blockWhileLoading != undefined)
            self.AjaxLoading(blockWhileLoading);
        else
            self.AjaxLoading(true);

        data.startTime = self.StartTime;
        data.functionName = self.FunctionName;

        $.ajax({
            url: self.RESTletURL,
            type: type,
            contentType: 'application/json',
            dataType: 'json',
            data: JSON.stringify(data),
            error: function (jqXHR, textStatus, errorThrown) {
                self._handleAjaxResponse(jqXHR, textStatus, errorThrown, onError);
            },
            success: function (result) {
                self._pendingResponseCount--;
                if (self._pendingResponseCount <= 0) {
                    self._pendingResponseCount = 0;
                    self.AjaxLoading(false);
                }

                self.StartTime = result.startTime;
                self.FunctionName = result.functionName;

                if (result.success === false) {
                    if (sessionStorage.getItem("companyname") != "error") {
                        if (onError) onError(result);
                        else self.Error(result.message);
                    }
                } else {
                    if (result.message) self.Message(result.message);
                    if (onSuccess) onSuccess(result);
                }
            },
            complete: function (jqXHR, status) {
                if (status == 'success' && !jqXHR.responseJSON?.success) {
                    if (jqXHR.responseJSON?.data?.hasOwnProperty('redirectToLoginURL')) {
                        sessionStorage.setItem("companyname", "error");
                    }
                }
            }
        });
    };

    self.LoadViaAjaxhtml = function (data, onSuccess, onError, type, blockWhileLoading) {
        ['userId', 'formsurl', 'companyid', 'companyname', 'LogoUrl', 'LoginUrl', 'imageURL', 'key'].forEach(key => {
            data[key] = sessionStorage.getItem(key) || '';
        });

        const startTime = new Date().getTime();
        type = type ? type : 'POST';

        self._pendingResponseCount++;
        if (blockWhileLoading != null && blockWhileLoading != undefined)
            self.AjaxLoading(blockWhileLoading);
        else
            self.AjaxLoading(true);

        data.startTime = self.StartTime;
        data.functionName = self.FunctionName;

        $.ajax({
            url: self.RESTletURL,
            type: type,
            contentType: 'application/json',
            dataType: 'html',
            data: JSON.stringify(data),
            error: function (jqXHR, textStatus, errorThrown) {
                self._handleAjaxResponse(jqXHR, textStatus, errorThrown, onError);
            },
            success: function (result) {
                if (onSuccess) onSuccess(result);
            },
            complete: function (jqXHR, status) {
                if (self._pendingResponseCount > 0) {
                    self._pendingResponseCount--;
                }
                if (self._pendingResponseCount <= 0) {
                    self._pendingResponseCount = 0;
                    self.AjaxLoading(false);
                }
            }
        });
    };

    self.Utils = {
        GetKeysForAssociativeArray: function (obj) {
            const keys = [];
            if (obj)
                for (const i in obj) keys.push(i)
            return keys;
        },
        HasKeys: function (obj) {
            if (obj) {
                for (const key in obj) return true;
            }
            return false;
        },
        FirstKey: function (obj) {
            if (obj) {
                for (const key in obj) return key;
            }
            return undefined;
        }
    };

    self.GetMomentFromDateAndFormat = function (date, dateFormat) {
        dateFormat = dateFormat || self.DateFormat;

        let m = moment(date, dateFormat, true);
        if (!m.isValid()) {
            const regEx = /\.|\\|-|\/| /g;
            dateFormat = dateFormat.replace(regEx, '');
            date = date.replace(regEx, '');
            m = moment(date, dateFormat, true);
        }
        return m;
    };

    self._initialState;
    self.InitializeState = function (state) {
        self._initialState = state;
        self.ChangeState(state);
    };

    self.ChangeState = function (state) {
        if (state && state.view) {
            self.CurrentView(state.view);
            if (state.focus) {
                setTimeout(self.FocusAndSelect, 1, state.focus);
            }
        }
    };

    if (window.history.pushState) {
        self.PushState = function (hash, state) {
            window.history.pushState(state, hash);
            self.ChangeState(state);
        };
        window.onpopstate = function (event) {
            const state = event.state || self._initialState;
            SessionManager.checkAndRedirectIfExpired(event); // Hook session check
            self.ChangeState(state);
        };
    } else {
        const stateHash = {};
        self.PushState = function (hash, state) {
            stateHash[hash] = state;
            location.hash = hash;
        };
        window.onhashchange = function (evt) {
            const hash = location.hash;
            SessionManager.checkAndRedirectIfExpired(evt); // Hook session check
            if (hash && hash.length > 0)
                self.ChangeState(stateHash[hash.substring(1, hash.length)]);
            else
                self.ChangeState(self._initialState);
        };
    }

    self.PushCalculatorView = function () {
        self.PushState('Calc', {
            view: 'viewCalculator',
            focus: ''
        });
    };
}

// Knockout Binding Handlers
ko.bindingHandlers.numericValue = {
    init: function (element, valueAccessor, allBindingsAccessor) {
        const underlyingObservable = valueAccessor();
        const interceptor = ko.dependentObservable({
            read: underlyingObservable,
            write: function (value) {
                if (value && !(isNaN(value) || isNaN(parseFloat(value)))) {
                    underlyingObservable(parseFloat(value));
                }
            }
        });
        ko.bindingHandlers.value.init(element, function () {
            return interceptor
        }, allBindingsAccessor);
    },
    update: ko.bindingHandlers.value.update
};

ko.bindingHandlers.calc = {
    init: function (element, valueAccessor, allBindingsAccessor, viewModel, bindingContext) {
        if (bindingContext.$root.Calc) {
            const root = bindingContext.$root;
            $(element).click(function () {
                root.Calc.Init(valueAccessor());
                root.PushCalculatorView();
                return false;
            });
        }
    }
};

ko.bindingHandlers.dateString = {
    update: function (element, valueAccessor, allBindingsAccessor, viewModel) {
        const value = valueAccessor();
        const allBindings = allBindingsAccessor();
        const valueUnwrapped = ko.utils.unwrapObservable(value);
        const pattern = allBindings.datePattern || 'mm/dd/yy';
        $(element).text($.datepicker.formatDate(pattern, valueUnwrapped));
    }
};

ko.bindingHandlers.tabOnEnter = {
    init: function (element, valueAccessor, allBindingsAccessor, viewModel) {
        $(element).keypress(function (event) {
            const keyCode = (event.which ? event.which : event.keyCode);
            if (keyCode == 13) {
                const underlyingObservable = valueAccessor();
                self.FocusAndSelect(underlyingObservable);
                return false;
            }
            return true;
        });
    }
};

// Wrap click/submit handlers to be safer
(function () {
    const originalClickInit = ko.bindingHandlers.click.init;
    const originalClickUpdate = ko.bindingHandlers.click.update;
    const originalSubmitInit = ko.bindingHandlers.submit.init;
    const originalSubmitUpdate = ko.bindingHandlers.submit.update;

    function createWrappedAccessor(valueAccessor, viewObject, isSort) {
        return function () {
            return function (data, event) {
                try {
                    const dataBind = event?.currentTarget?.getAttribute('data-bind') || 'unknown';
                    if (valueAccessor()) {
                        valueAccessor().call(viewObject, data, event);
                    } else {
                        console.warn("No accessor defined for " + dataBind);
                    }
                } catch (e) {
                    console.error("Error in handler:", e);
                }
            };
        };
    }

    ko.bindingHandlers.click = {
        init: function (element, valueAccessor, allBindingsAccessor, viewObject) {
            originalClickInit(element, createWrappedAccessor(valueAccessor, viewObject), allBindingsAccessor, viewObject);
        },
        update: originalClickUpdate
    };

    ko.bindingHandlers.submit = {
        init: function (element, valueAccessor, allBindingsAccessor, viewObject) {
            originalSubmitInit(element, createWrappedAccessor(valueAccessor, viewObject), allBindingsAccessor, viewObject);
        },
        update: originalSubmitUpdate
    };
})();


ko.bindingHandlers.sort = {
    init: function (element, valueAccessor, allBindingsAccessor, viewModel, bindingContext) {
        let asc = false;
        element.style.cursor = 'pointer';

        $(element).click(function () {
            const value = valueAccessor();
            const prop = value.prop;
            const data = value.arr;

            asc = !asc;

            data.sort(function (left, right) {
                let rec1 = left;
                let rec2 = right;

                if (!asc) {
                    rec1 = right;
                    rec2 = left;
                }

                const props = prop.split('.');
                for (const i in props) {
                    let propName = props[i];
                    const parenIndex = propName.indexOf('()');
                    if (parenIndex > 0) {
                        propName = propName.substring(0, parenIndex);
                        rec1 = rec1[propName]();
                        rec2 = rec2[propName]();
                    } else {
                        rec1 = rec1[propName];
                        rec2 = rec2[propName];
                    }
                }

                return rec1 == rec2 ? 0 : rec1 < rec2 ? -1 : 1;
            });
        });
    }
};

// URL Query String Parser
const QueryString = (function () {
    const query_string = {};
    const query = window.location.search.substring(1);
    const vars = query.split("&");
    for (let i = 0; i < vars.length; i++) {
        const pair = vars[i].split("=");
        if (typeof query_string[pair[0]] === "undefined") {
            query_string[pair[0]] = pair[1];
        } else if (typeof query_string[pair[0]] === "string") {
            const arr = [query_string[pair[0]], pair[1]];
            query_string[pair[0]] = arr;
        } else {
            query_string[pair[0]].push(pair[1]);
        }
    }
    return query_string;
})();

// Session Management Module
const SessionManager = (function () {
    let timeout;
    let isSessionExpired = false;

    const modalHTML = `
    <div id="customModal" style="display: none; position: fixed; left: 0; top: 0; width: 100%; height: 100%; background-color: rgba(0, 0, 0, 0.5); z-index: 9999;">
        <div style="background-color: white; margin: 15% auto; padding: 20px; border: 1px solid #888; width: 30%; text-align: center;">
            <p>Session has been expired. Please login again.</p>
            <button id="modalOkButton" style="background-color: #4CAF50; color: white; padding: 10px 20px; border: none; cursor: pointer;">OK</button>
        </div>
    </div>
    `;

    function init() {
        if ($('#customModal').length === 0) {
            $('body').append(modalHTML);
        }

        // Event listeners for activity
        $(document).on('mouseover keypress', resetTimer);

        // Setup modal button
        $('body').on('click', '#modalOkButton', function () {
            $('#customModal').hide();
            const loginUrl = sessionStorage.getItem('LoginUrl');
            if (loginUrl) window.location.href = loginUrl;
        });

        startTimer();
        checkAndRedirectIfExpired();
    }

    function resetTimer() {
        if (!isSessionExpired) {
            clearTimeout(timeout);
            timeout = null;
            startTimer();
        }
    }

    function startTimer() {
        const loginUrl = sessionStorage.getItem('LoginUrl');
        const keyvalue = sessionStorage.getItem('key');

        if (loginUrl && keyvalue) {
            if (!timeout) {
                timeout = setTimeout(handleTimeout, CONFIG.TIMEOUT_DURATION);
            }
        }
    }

    function handleTimeout() {
        const usrid = sessionStorage.getItem('userId');
        if (!usrid) return;

        try {
            $.ajax({
                url: CONFIG.NETSUITE_SCRIPT_URL + "&id=" + usrid,
                type: 'POST',
                data: { setdata: "" },
                success: function (response) {
                    $('#customModal').show();
                    isSessionExpired = true;
                    sessionStorage.setItem('isSessionExpired', 'true');
                },
                error: function (xhr, status, error) {
                    console.error('Session Timeout Check Error:', error);
                }
            });
        } catch (error) {
            console.error('Session Timeout Error:', error);
        }
    }

    function checkAndRedirectIfExpired(event) {
        isSessionExpired = sessionStorage.getItem('isSessionExpired') === 'true';
        if (isSessionExpired) {
            if (event) event.preventDefault();
            $('#customModal').show();
            const loginUrl = sessionStorage.getItem('LoginUrl');
            if (loginUrl) window.location.href = loginUrl;
            // Prevent backing into the page
            history.pushState(null, null, location.href);
        }
    }

    return {
        init: init,
        resetTimer: resetTimer,
        checkAndRedirectIfExpired: checkAndRedirectIfExpired
    };
})();

// Dark Mode Management Module
const DarkModeManager = (function () {
    function init() {
        // Load saved preference
        const savedDarkMode = localStorage.getItem('darkMode');
        if (savedDarkMode === 'true') {
            document.body.classList.add('dark-mode');
        }

        // Event delegation for toggle button
        document.addEventListener('click', function (event) {
            if (event.target.id === 'dark-mode-toggle' || event.target.closest('#dark-mode-toggle')) {
                toggleDarkMode();
            }
        });
    }

    function toggleDarkMode() {
        document.body.classList.toggle('dark-mode');
        const isDarkMode = document.body.classList.contains('dark-mode');
        localStorage.setItem('darkMode', isDarkMode);
    }

    return {
        init: init
    };
})();



$(document).ready(function () {
    // Focus helper
    $('body').keypress(function (e) {
        if (document.activeElement === this) {
            $('input:visible').first().focus();
        }
    });

    // Prevent context menu (right click) if strictly needed, keeping generic prevention
    window.addEventListener('contextmenu', function (e) {
        e.preventDefault();
    });

    // NOTE: Removed hostile anti-debugging key listeners (F12, Ctrl+Shift+I, etc.)

    SessionManager.init();
    DarkModeManager.init();

    // Observer to hide the Support item from the sidebar
    const observer = new MutationObserver(function (mutations) {
        mutations.forEach(function (mutation) {
            if (mutation.addedNodes.length) {
                mutation.addedNodes.forEach(function (node) {
                    if (node.nodeType === 1 && node.tagName === 'LI') {
                        // Check if this LI contains "Support" and "support_agent"
                        if (node.innerHTML.includes('Support') && node.innerHTML.includes('support_agent')) {
                            node.style.display = 'none';
                        }
                    }
                });
            }
        });
    });

    // Start observing the sidebar menu for changes
    // Iterate to find the element, as it might be created dynamically or exist in static HTML
    const checkSidebarAndObserve = setInterval(function () {
        const sidebarMenu = document.getElementById('sidebarmenu');
        if (sidebarMenu) {
            observer.observe(sidebarMenu, { childList: true, subtree: true });
            clearInterval(checkSidebarAndObserve);
        }
    }, 100);
});

window.addEventListener('load', function () {
    const usrid = sessionStorage.getItem('userId');
    const loginUrl = sessionStorage.getItem('LoginUrl');

    $('#logoutButton').on('click', function (event) {
        event.preventDefault();

        if (usrid) {
            $.ajax({
                url: CONFIG.NETSUITE_SCRIPT_URL + "&id=" + usrid,
                type: 'POST',
                data: { setdata: "" },
                success: function () {
                    if (loginUrl) window.location.href = loginUrl;
                },
                error: function (xhr, status, error) {
                    console.error('Logout Error:', error);
                    // Force redirect anyway
                    if (loginUrl) window.location.href = loginUrl;
                }
            });
        } else {
            if (loginUrl) window.location.href = loginUrl;
        }
    });

    // Check session on load
    if (sessionStorage.getItem('isSessionExpired') === 'true') {
        if (loginUrl) window.location.href = loginUrl;
    }
});

function nullCheck(value) {
    return (value != null && value !== '' && value !== undefined && value !== 'NaN');
}