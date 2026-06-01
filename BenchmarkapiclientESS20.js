define(['N/record', 'N/log', 'N/runtime', 'N/search', 'N/https'], function(record, log, runtime, search, https) {

    var wmsConfigFeatures = function() {
        var context = runtime.getCurrentScript();
        return {
            advancedbinmanagement: context.getFeature('ADVBINSERIALLOTMGMT'),
            barcodes: context.getFeature('BARCODES'),
            binmanagement: context.getFeature('BINMANAGEMENT'),
            locations: context.getFeature('LOCATIONS'),
            multivendor: context.getFeature('MULTIVENDOR'),
            pickpackship: context.getFeature('PICKPACKSHIP'),
            subsidiaries: context.getFeature('SUBSIDIARIES'),
            matrixitems: context.getFeature('MATRIXITEMS'),
            multilocationinventory: context.getFeature('MULTILOCINVT'),
            serializedinventory: context.getFeature('SERIALIZEDINVENTORY'),
            lotnumberedinventory: context.getFeature('LOTNUMBEREDINVENTORY'),
            workinprocess: context.getFeature('MFGWORKINPROCESS'),
            unitsofmeasure: true,
            website: true,
            webstore: true
        };
    };

    var wmsConfigLicensedFeatures = function() {
        return {
            "error": false,
            "features": ["bincount_ln", "bincount_sn", "binputaway_ln", "binputaway_sn", "binreplenishment_ln", "binreplenishment_sn", "bintransferlot_ln", "bintransferserial_sn", "bintransfer_sn", "cyclecount_ln", "cyclecount_sn", "inventorysetup_ln", "inventorysetup_sn", "inventorytransfer_ln", "inventorytransfer_sn", "locationcount_ln", "locationcount_sn", "physicalcount_ln", "physicalcount_sn", "plannedbintransfer_ln", "plannedbintransfer_sn", "porec_ln", "porec_sn", "printservice", "sopickadvanced_ln", "sopickadvanced_sn", "sopickmultiple_ln", "sopickmultiple_sn", "sopick_ln", "sopick_sn", "topick_ln", "topick_sn", "torec_ln", "torec_sn", "wocompletionbackflush_ln", "wocompletionbackflush_sn", "wocompletion_ln", "wocompletion_sn", "woissuecomponent_ln", "woissuecomponent_sn"]
        };
    };

    function loadPreferenceValue(dataIn) {
        if (!dataIn.hasOwnProperty('record')) throw new Error('Missing record property.');
        var record = dataIn.record;

        if (!record.hasOwnProperty('type')) throw new Error('Missing type property.');
        if (!record.hasOwnProperty('field')) throw new Error('Missing field property.');

        return runtime.getCurrentScript().getPreference(record.field);
    }

    function loadPreferenceValues(dataIn) {
        var results = {};
        var record = dataIn.record || [];

        record.forEach(function(obj) {
            if (obj.hasOwnProperty('type') && obj.hasOwnProperty('field')) {
                var result = {};
                result[obj.field] = runtime.getCurrentScript().getPreference(obj.field);
                results[obj.type] = result;
            }
        });
        log.debug('loadPreferenceValues', JSON.stringify(results));
        return results;
    }

    function apiPost(dataIn) {
        var EPISODES = {};
        EPISODES[dataIn.command + "Process_start"] = new Date().getTime();
        var result = checkMessage(dataIn);

        if (!result) {
            try {
                // Simulate function call with fake data
                result = {};
                for (var i = 0; i <= 50; i++) {
                    result["prop" + i] = "This is not real data. But it has a number: " + i;
                }
                if (!(result instanceof rfobjSuccess) && !(result instanceof rfobjError))
                    result = new rfobjSuccess(result);
            } catch (e) {
                result = handleError(e);
            }
        }

        EPISODES[dataIn.command + "Process_end"] = new Date().getTime();
        result.queue = EPISODES;
        log.debug('apiPost result', JSON.stringify(result));
        return result;
    }

    function globalSearchFirst(keywords, type) {
        var results = search.global({ keywords: keywords });
        if (results && results.length > 0) {
            for (var i = 0; i < results.length; i++) {
                var r = results[i];
                if (type === r.recordType) {
                    return record.load({
                        type: type,
                        id: r.id
                    });
                }
            }
        }
        return undefined;
    }

    function setStartTime() {
        var currentTime = new Date().toUTCString();
        runtime.getCurrentScript().setSessionObject('rfs_startTime', currentTime);
        log.debug('Set Start Time', currentTime);
    }

    function getCompanyObject(config) {
        var arrCompanyFields = {};
        var fields = config.getAllFields();
        fields.forEach(function(fieldId) {
            var field = config.getField(fieldId);
            if (field) {
                arrCompanyFields[fieldId] = field.getType() !== 'select' ? config.getFieldValue(fieldId) : config.getFieldText(fieldId);
            }
        });
        return JSON.stringify(arrCompanyFields);
    }

    function setupCustomer(fromVersion, toVersion) {
        return rfobjLicenseModule.addCustomer({ fromVersion: fromVersion, toVersion: toVersion });
    }

    function runScripts(type) {
        if (type === 'INSTALL' || type === 'UPDATE') {
            populatePreferences();
        }
    }

    function populatePreferences() {
        // Placeholder for scheduling script to populate customer preferences
        // runtime.scheduleScript('customscript_rfs_ss_populatecustpref', 'customdeploy_rfs_ss_populatecustpref');
    }

    function clearLicense(arrUsers) {
        return rfobjLicenseModule.deleteRunningUsers(arrUsers);
    }

    function validateUser (functionName, isTransaction) {
        var validationResult = { success: true, message: '', data: '' };
        validationResult = rfobjLicenseModule.isValidForFunction(functionName, isTransaction);
        if (validationResult.success) {
            runtime.getCurrentScript().setSessionObject('rfs_features', !validationResult.data || validationResult.data.didError ? null : JSON.stringify(validationResult.data.enabledFeatures));
        }
        return validationResult;
    }

    function getRunningUsers() {
        return rfobjLicenseModule.getRunningUsers();
    }

    function trackBundleAction(action, fromVersion, toVersion) {
        return rfobjBundleModule.trackBundleAction({ action: action, fromVersion: fromVersion, toVersion: toVersion });
    }

    function getRecordIdGlobalSearch(keywords, type) {
        var results = search.global({ keywords: keywords });
        var matches = [];
        if (results && results.length > 0) {
            if (!Array.isArray(type)) {
                type = [type];
            }
            results.forEach(function(r) {
                type.forEach(function(t) {
                    if (t === r.recordType) {
                        matches.push(r.id);
                    }
                });
            });
        }
        return matches;
    }

    function getRecordById(datain) {
        return record.load({
            type: datain.recordtype,
            id: datain.id
        });
    }

    function submitRecord(recordData, isDoSourcing, checkFeatures) {
        if (isDoSourcing == null || isDoSourcing == undefined) {
            isDoSourcing = false;
        }
        var id = record.submit({
            type: recordData.type,
            values: recordData.values,
            doSourcing: isDoSourcing
        });
        return id;
    }

    function updateRecord(datain) {
        if (!datain.recordtype) {
            throw new Error('Missing Recordtype');
        }
        var recordData = record.load({
            type: datain.recordtype,
            id: datain.id
        });
        for (var fieldname in datain) {
            if (datain.hasOwnProperty(fieldname) && fieldname !== 'recordtype' && fieldname !== 'id') {
                var value = datain[fieldname];
                if (value && typeof value !== 'object') {
                    recordData.setValue({
                        fieldId: fieldname,
                        value: value
                    });
                }
            }
        }
        return record.submit({
            type: recordData.type,
            values: recordData.values
        });
    }

    function checkMessage(dataIn) {
        if (!dataIn.hasOwnProperty('command')) {
            return new rfobjError('Missing command property on message.');
        }
        if (dataIn.hasOwnProperty('start') && dataIn.start) {
            setStartTime();
        }
        return undefined;
    }

    function handleError(e) {
        if (e instanceof rfobjError) {
            return e;
        } else {
            var message = e.toString();
            if (e instanceof nlobjError) {
                message = e.getDetails() || "Unknown Error";
            }
            return new rfobjError(message);
        }
    }

    function objSuccess(data, message) {
        this.success = true;
        log.debug('inside rfobjSuccess', 'inside rfobjSuccess');
        this.data = data;
        this.message = message;
        this.startTime = getStartTime();
        this.functionName = getFunctionName();
    }
 function rfobjSuccesshtml(data, message) {
        log.debug('inside rfobjSuccesshtml', 'inside rfobjSuccesshtml');
        this.data = data;
    }
    function rfobjError(message) {
        this.success = false;
        log.debug('inside rfobjError', 'inside rfobjError');
        this.data = null;
        this.message = message;
        this.startTime = getStartTime();
        this.functionName = getFunctionName();
    }

  function getStartTime() {
        return new Date().getTime();
    }

    function getFunctionName() {
        return "LibraryFunctionName"; // Replace with actual function name if needed
    }

    return {
        wmsConfigFeatures: wmsConfigFeatures,
        wmsConfigLicensedFeatures: wmsConfigLicensedFeatures,
        loadPreferenceValue: loadPreferenceValue,
        loadPreferenceValues: loadPreferenceValues,
        apiPost: apiPost,
		objSuccess:objSuccess,
		rfobjError:rfobjError,
        globalSearchFirst: globalSearchFirst,
        setStartTime: setStartTime,
        getCompanyObject: getCompanyObject,
        setupCustomer: setupCustomer,
        runScripts: runScripts,
        populatePreferences: populatePreferences,
        clearLicense: clearLicense,
        validate: validateUser,
        getRunningUsers: getRunningUsers,
        trackBundleAction: trackBundleAction,
        getRecordIdGlobalSearch: getRecordIdGlobalSearch,
        getRecordById: getRecordById,
        submitRecord: submitRecord,
        updateRecord: updateRecord,
        checkMessage: checkMessage,
        handleError: handleError,
		rfobjSuccesshtml:rfobjSuccesshtml
    };
});