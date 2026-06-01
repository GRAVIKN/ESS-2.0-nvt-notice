/**
 * This is how you export the function so it can be accessed properly in your main file.
 */
/**
 * @NApiVersion 2.1
 * @NModuleScope Public
 */
define(['N/record', 'N/search', 'N/log', 'N/url', 'N/format', 'N/file', './MomentESS20.js'], function (record, search, log, url, format, file, moment) {

    function GetFolderID(companyid) {
        try {
            log.debug("In-GetFolderID", "In-GetFolderID");
            var recs = [];

            if (nullcheck(companyid)) {
                // Create filters
                var filters = [];
                filters.push(search.createFilter({
                    name: 'custrecord_account_id',
                    operator: search.Operator.IS,
                    values: companyid
                }));
                filters.push(search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: 'F'
                }));

                // Create columns
                var columns = [];
                columns.push(search.createColumn({ name: 'custrecord_pls_expense_file' }));
                columns.push(search.createColumn({ name: 'custrecord_pls_leave_file' }));
                columns.push(search.createColumn({ name: 'custrecord_pls_itdeclarationfileid' }));
                columns.push(search.createColumn({ name: 'custrecord_pls_company_doc' }));
                columns.push(search.createColumn({ name: 'custrecord_pls_file_upload_url_for_exp' }));//

                columns.push(search.createColumn({ name: 'custrecord_pls_leave_management' }));
                columns.push(search.createColumn({ name: 'custrecord_pls_emp_teams_birthday' }));

                // Perform the search
                var searchResult = search.create({
                    type: 'customrecord_lms_customer_master',
                    filters: filters,
                    columns: columns
                }).run().getRange({ start: 0, end: 10 }); // Adjust the range as needed

                // Process results
                if (searchResult) {
                    for (var i = 0; i < searchResult.length; i++) {
                        var rec = {
                            "custrecord_pls_expense_file": searchResult[i].getValue('custrecord_pls_expense_file'),
                            "custrecord_pls_leave_file": searchResult[i].getValue('custrecord_pls_leave_file'),
                            "custrecord_pls_itdeclarationfileid": searchResult[i].getValue('custrecord_pls_itdeclarationfileid'),
                            "custrecord_pls_company_doc": searchResult[i].getValue('custrecord_pls_company_doc'),
                            "custrecord_pls_file_upload_url_for_exp": searchResult[i].getValue('custrecord_pls_file_upload_url_for_exp'),
                            "custrecord_pls_leave_management": searchResult[i].getValue('custrecord_pls_leave_management'),
                            "custrecord_pls_emp_teams_birthday": searchResult[i].getValue('custrecord_pls_emp_teams_birthday')
                        };
                        recs.push(rec);
                    }
                }
            }
            return recs;
        } catch (ex) {
            log.error("GetFolderID Error", "In GetFolderID - " + ex);
        }
    }

    function getampmlist(dataIn) {
        log.debug("In-ampmtypelist", "In-ampmtypelist")
        try {
            var ampmlist = [];
            var ampmsearch = search.create({
                type: "customlistplstimezomefor12",
                filters: [
                    ["isinactive", "is", "F"]
                ],
                columns: [
                    search.createColumn({ name: "internalid", sort: search.Sort.ASC }),
                    search.createColumn({ name: "name" })
                ]
            });

            var searchResult = ampmsearch.run().getRange({ start: 0, end: 1000 });
            if (searchResult) {
                for (var j = 0; j < searchResult.length; j++) {
                    var getResultArr = {
                        "id": searchResult[j].getValue("internalid"),
                        "name": searchResult[j].getValue("name")
                    };
                    ampmlist.push(getResultArr);
                }
            }
            var data = {
                "ampmlist": ampmlist
            };
            return data;
        } catch (err) {
            log.error({
                title: 'getampmlist',
                details: 'getampmlist ' + err
            });
        }
    }

    function Datefix(dt) {
        try {
            // if (!dt || typeof dt !== "string") {
            //     throw new Error("Invalid input. Expected a date string in DD/MM/YYYY format.");
            // }

            // // Split the date into parts
            // var parts = dt.split("/");
            // if (parts.length !== 3) {
            //     throw new Error("Invalid date format. Expected DD/MM/YYYY.");
            // }

            // // Convert parts to numbers
            // var day = parseInt(parts[0], 10);
            // var month = parseInt(parts[1], 10) - 1; // JavaScript months are 0-indexed
            // var year = parseInt(parts[2], 10);

            // // Create a Date object
            // var formattedDate = new Date(year, month, day);
            // if (isNaN(formattedDate)) {
            //     throw new Error("Invalid date. Could not parse.");
            // }
            var dateObject = new Date(dt);
            var nsDate = moment(dateObject, 'DD/MM/YYYY').format('DD/MM/YYYY');
            log.debug("nsDate", nsDate)
            // // Convert to NetSuite format
            // var nsDate = format.format({
            //     value: dateObject,
            //     type: format.Type.DATE
            // });

            return nsDate;

        } catch (error) {
            log.error("Datefix Error", error.message);
            return null;
        }

    }

    function getFileName(fileId) {
        var loadedFile = file.load({ id: fileId });
        return loadedFile.name;
    }

    function getFileUrl(fileId) {
        var loadedFile = file.load({ id: fileId });
        return loadedFile.url;
    }
    function loadLeaveTypes(dataIn) {
        try {
            var recs = [];
            var calenderId = dataIn.hhdcalendarid
            log.debug("calenderId", calenderId);
            log.debug("dataIn.userId", dataIn.userId);
            // Search for employee leave enrollment
            var enrollmentSearch = search.create({
                type: 'customrecord_pls_emp_leave_enrollment',
                filters: [
                    ['custrecord_pls_leaveenroll_empname', 'anyof', dataIn.userId],
                    'AND',
                    ['custrecordpls_leaveenroll_empcalender', 'anyof', calenderId]
                ],
                columns: [
                    search.createColumn({ name: 'internalid' })
                ]
            });

            var enrollmentId = "";
            enrollmentSearch.run().each(function (result) {
                enrollmentId = result.getValue({ name: 'internalid' });
                return true; // Continue to next result custrecordpls_leaveenroll_empcalender
            });
            log.debug("enrollmentId", enrollmentId);
            if (enrollmentId) {
                // Search for leave entitlement
                var leaveEntitlementSearch = search.create({
                    type: 'customrecord_pls_empleventitle',
                    filters: [
                        ['custrecord_pls_ref_empenrollment', 'anyof', enrollmentId],
                        'AND',
                        ['isinactive', 'is', 'F'],
                        'AND',
                        ['custrecord_pls_ele_type.custrecord_pls_leave_entitlement', 'is', 'T'],
                        'AND',
                        ['custrecord_pls_ele_type.isinactive', 'is', 'F'],
                        'AND', ['custrecord_pls_ele_type.custrecord_pls_leavetype_subsidiary', 'anyof', dataIn.hhdSubsidiaryValue]
                    ],
                    columns: [
                        search.createColumn({ name: 'internalid' }),
                        search.createColumn({ name: 'custrecord_pls_ele_type' }),
                        search.createColumn({ name: 'custrecord_pls_ele_ballevae' })
                    ]
                });

                leaveEntitlementSearch.run().each(function (result) {
                    var rec = {
                        "id": result.getValue({ name: 'custrecord_pls_ele_type' }),
                        "leaveType": result.getText({ name: 'custrecord_pls_ele_type' })
                    };
                    recs.push(rec);
                    return true; // Continue to next result
                });
            }

            var data = {
                "leaveTypeList": recs,
                "error": null
            };
            return data;
        } catch (ex) {
            log.debug("Load Leave Types", "Error: " + ex);
        }
    }
    function GetHolidayList(dataIn) {
        try {
            var calendar = dataIn.hhdcalendarid;
            var recs = [];
            log.debug("Calendaridleave", calendar);

            // Perform the search
            var results = search.create({
                type: 'customrecord_pls_publicholiday', // Adjust the record type as necessary
                filters:
                    [
                        ["custrecord_pls_holiday_refcalend.internalid", "anyof", calendar]
                    ],
                columns: [
                    'internalid', // Adjust the column IDs as necessary
                    'custrecord_pls_holiday_refcalend', // Assuming this is the employee calendar field
                    'custrecord_pls_holiday_date' // Assuming this is the holiday date field
                ]
            }).run().getRange({ start: 0, end: 1000 }); // Adjust the range as necessary
            log.debug("Calendar-holidys", results.length);
            if (results) {
                for (var j = 0; j < results.length; j++) {
                    // var empCalendar = results[j].getValue({ name: 'custrecord_emp_calendar' });

                    if (calendar) {
                        var rec = {
                            "internalID": results[j].getValue({ name: 'internalid' }),
                            "holidayDate": results[j].getValue({ name: 'custrecord_pls_holiday_date' })
                        };
                        recs.push(rec);
                    }
                }
            }
            log.debug("Employee Calendar", JSON.stringify(recs));
            return {
                "HolidayList": recs,
                "error": null
            };
        } catch (ex) {
            log.debug("loadHolidayList", "loadHolidayList " + ex);
            return {
                "HolidayList": [],
                "error": ex.message
            };
        }
    }

    function GetHolidayListarray(dataIn) {
        try {
            var calendar = dataIn.hhdcalendarid;
            var recs = [];
            log.debug("Calendaridleave", calendar);

            // Perform the search
            var results = search.create({
                type: 'customrecord_pls_publicholiday', // Adjust the record type as necessary
                filters:
                    [
                        ["custrecord_pls_holiday_refcalend.internalid", "anyof", calendar]
                    ],
                columns: [
                    'internalid', // Adjust the column IDs as necessary
                    'custrecord_pls_holiday_refcalend', // Assuming this is the employee calendar field
                    'custrecord_pls_holiday_date' // Assuming this is the holiday date field
                ]
            }).run().getRange({ start: 0, end: 1000 }); // Adjust the range as necessary
            log.debug("Calendar-holidys", results.length);
            if (results) {
                for (var j = 0; j < results.length; j++) {
                    // var empCalendar = results[j].getValue({ name: 'custrecord_emp_calendar' });

                    if (calendar) {

                        recs.push(results[j].getValue({ name: 'custrecord_pls_holiday_date' }));
                    }
                }
            }
            log.debug("Employee Calendar", JSON.stringify(recs));
            var holidayList = '"' + recs.join('","') + '"';
            return {
                "HolidayList": holidayList,
                "error": null
            };
        } catch (ex) {
            log.debug("loadHolidayList", "loadHolidayList " + ex);
            return {
                "HolidayList": [],
                "error": ex.message
            };
        }
    }
    function getCheckBal(leaveId) {
        try {
            // Load the leave type record
            var leaveTypeRecord = record.load({
                type: 'customrecord_pls_leavetype',
                id: leaveId
            });

            // Get the leave balance from the record
            var checkBal = leaveTypeRecord.getValue({
                fieldId: 'custrecord_pls_leave_checkbalance'
            });

            return checkBal; // Return leave balance
        } catch (error) {
            log.error({
                title: 'Error retrieving leave balance',
                details: error.message
            });
            return null; // Return null in case of error
        }
    }
    function nullcheck(value) {
        if (value != null && value != '' && value != undefined && value != 'NaN') {
            return true;
        } else {
            return false;
        }
    }


    function PopulateLeaveBal(dataIn) {
        try {
            var lvttype = dataIn.leaveId;
            var isweeklyoffcheck = false;
            var isFirstHalfDayAppli = false;
            var isSecondHalfDayAppli = false;
            var isbalancenegative = false;
            var docRequired = false;
            var actualleavecount = 0;
            var actualhalfdayleavcount = 0;
            var leaveBalance = "";
            var intitlementId = "";
            var checkBal = false;
            var entitlefullyear = 0;

            var filter = [];
            var columns = [];

            filter.push(search.createFilter({
                name: 'custrecord_pls_leaveenroll_empname',
                operator: search.Operator.ANYOF,
                values: dataIn.userId
            }));
            filter.push(search.createFilter({
                name: 'custrecordpls_leaveenroll_empcalender',
                operator: search.Operator.IS,
                values: 2
            }));

            columns.push(search.createColumn({ name: 'internalid' }));

            var enrollmentSearch = search.create({
                type: 'customrecord_pls_emp_leave_enrollment',
                filters: filter,
                columns: columns
            });

            var enrollmentId = "";
            var results = enrollmentSearch.run().getRange({ start: 0, end: 1000 });
            if (results.length > 0) {
                enrollmentId = results[0].getValue('internalid'); // get enrollmentId
            }

            var filter1 = [];
            var columns1 = [];
            filter1.push(search.createFilter({
                name: 'custrecord_pls_ref_empenrollment',
                operator: search.Operator.IS,
                values: enrollmentId
            }));
            filter1.push(search.createFilter({
                name: 'custrecord_pls_ele_type',
                operator: search.Operator.IS,
                values: dataIn.leaveId
            }));

            columns1.push(search.createColumn({ name: 'internalid' }));
            columns1.push(search.createColumn({ name: 'custrecord_pls_ele_ballevae' }));
            columns1.push(search.createColumn({ name: 'custrecord_pls_ele_fullyearenilement' }));
            columns1.push(search.createColumn({ name: 'custrecord_pls_considerweeklyof', join: 'CUSTRECORD_PLS_ELE_TYPE' }));
            columns1.push(search.createColumn({ name: 'custrecord_pls_leave_checkbalance', join: 'CUSTRECORD_PLS_ELE_TYPE' }));
            columns1.push(search.createColumn({ name: 'custrecord_attachment_require', join: 'CUSTRECORD_PLS_ELE_TYPE' }));
            columns1.push(search.createColumn({ name: 'custrecord_aplicable_half_day', join: 'CUSTRECORD_PLS_ELE_TYPE' }));
            columns1.push(search.createColumn({ name: 'custrecord_plsmaximumapplicationcount', join: 'CUSTRECORD_PLS_ELE_TYPE' }));
            columns1.push(search.createColumn({ name: 'custrecord_plsmaximumhalfdayapplicationi', join: 'CUSTRECORD_PLS_ELE_TYPE' }));
            columns1.push(search.createColumn({ name: 'custrecord_plsallownegativebalanceuptill', join: 'CUSTRECORD_PLS_ELE_TYPE' }));

            var leaveTypeSearch = search.create({
                type: 'customrecord_pls_empleventitle',
                filters: filter1,
                columns: columns1
            });

            var results1 = leaveTypeSearch.run().getRange({ start: 0, end: 1000 });
            if (results1.length > 0) {
                var result = results1[0];
                intitlementId = result.getValue('internalid');
                leaveBalance = result.getValue('custrecord_pls_ele_ballevae') || 0; // get balance leave
                isweeklyoffcheck = result.getValue("custrecord_pls_considerweeklyof", "CUSTRECORD_PLS_ELE_TYPE");
                docRequired = result.getValue("custrecord_attachment_require", "CUSTRECORD_PLS_ELE_TYPE");
                checkBal = result.getValue("custrecord_pls_leave_checkbalance", "CUSTRECORD_PLS_ELE_TYPE");
                isFirstHalfDayAppli = result.getValue("custrecord_aplicable_half_day", "CUSTRECORD_PLS_ELE_TYPE") === "T";
                actualleavecount = result.getValue("custrecord_plsmaximumapplicationcount", "CUSTRECORD_PLS_ELE_TYPE");
                actualhalfdayleavcount = result.getValue("custrecord_plsmaximumhalfdayapplicationi", "CUSTRECORD_PLS_ELE_TYPE");
                isbalancenegative = result.getValue("custrecord_plsallownegativebalanceuptill", "CUSTRECORD_PLS_ELE_TYPE");
                entitlefullyear = result.getValue('custrecord_pls_ele_fullyearenilement');
            }

            var leavecount = getappliedleavecount(dataIn, dataIn.leaveId);
            var halfdayleavecount = getappliedhalfdayleavecount(dataIn, dataIn.leaveId);
            var totalrequeteddays = getrequeteddays(dataIn);
            var subleaveTypeList = subloadLeaveTypes(lvttype);
            //  CR 26-05-2026 start
            var leavefields = ['custrecord_pls_leave_reason_required', 'custrecord_pls_required_validation_days', 'custrecord_pls_validation_days'];
            var memorequired = false;
            if (lvttype) {
                var leaveTypeRec = search.lookupFields({
                    type: 'customrecord_pls_leavetype',
                    id: lvttype,
                    columns: leavefields
                });
                memorequired = leaveTypeRec.custrecord_pls_leave_reason_required;
            }
            log.debug("memorequired", memorequired);
            // CR 26-05-2026 end
            var data = {
                "intitlementId": intitlementId,
                "leaveBalance": leaveBalance,
                "checkBal": checkBal,
                "docRequired": docRequired,
                "isFirstHalfDayAppli": isFirstHalfDayAppli,
                "isweeklyoffcheck": isweeklyoffcheck,
                "leavecount": leavecount,
                "subleaveTypeList": subleaveTypeList.subleaveTypeList,
                "actualleavecount": actualleavecount,
                "actualhalfdayleavcount": actualhalfdayleavcount,
                "halfdayleavecount": halfdayleavecount,
                "isbalancenegative": isbalancenegative,
                'entitlefullyear': entitlefullyear,
                "totalrequeteddays": totalrequeteddays,
                "memorequired": memorequired,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error("In Populate Balance Leave", "Error: " + ex.message);
            return { error: ex.message };
        }
    }
    function getappliedleavecount(dataIn, leaveId) {
        try {
            var leaveCount = 0;

            var customrecord_pls_empleaveapplicationSearch = search.create({
                type: 'customrecord_pls_empleaveapplication',
                filters: [
                    ['custrecord_pls_empla_name', 'anyof', dataIn.userId],
                    'AND',
                    ['custrecord_pls_leave_empcalender', 'anyof', 4],
                    'AND',
                    ['custrecord_pls_emplastatus', 'anyof', '1', '4', '6', '7', '11', '10'],
                    'AND',
                    ['custrecord_pls_empla_type', 'anyof', leaveId]
                ],
                columns: [
                    search.createColumn({
                        name: 'internalid',
                        summary: 'COUNT'
                    })
                ]
            });

            var searchResult = customrecord_pls_empleaveapplicationSearch.run().getRange({
                start: 0,
                end: 1
            });

            if (searchResult.length > 0) {
                leaveCount = searchResult[0].getValue({
                    name: 'internalid',
                    summary: 'COUNT'
                });
            }
        } catch (ex) {
            log.debug({
                title: 'getAppliedLeaveCount Error',
                details: 'In getAppliedLeaveCount: ' + ex.message
            });
        }
        return leaveCount;
    }

    function getappliedhalfdayleavecount(dataIn, leaveId) {
        try {
            var halfDayLeaveCount = 0;

            // Create a search to find half-day leave applications
            var customRecordSearch = search.create({
                type: 'customrecord_pls_empleaveapplication',
                filters: [
                    [
                        [
                            ['custrecord_pls_empla_name', 'anyof', dataIn.userId],
                            'AND',
                            ['custrecord_pls_leave_empcalender', 'anyof', 4],
                            'AND',
                            ['custrecord_pls_empla_type', 'anyof', leaveId]
                        ],
                        'AND',
                        [
                            ['custrecord_pls_emp_fromhd', 'is', 'T'],
                            'OR',
                            ['custrecord_pls_emp_tohalfday', 'is', 'T']
                        ]
                    ]
                ],
                columns: [
                    search.createColumn({
                        name: 'internalid',
                        summary: 'COUNT'
                    })
                ]
            });

            // Run the search and get the results
            var searchResult = customRecordSearch.run().getRange({
                start: 0,
                end: 1
            });

            // Check if there are results and get the count
            if (searchResult.length > 0) {
                halfDayLeaveCount = searchResult[0].getValue({
                    name: 'internalid',
                    summary: 'COUNT'
                });
            }
        } catch (ex) {
            log.debug({
                title: 'getAppliedHalfDayLeaveCount Error',
                details: 'In getAppliedHalfDayLeaveCount: ' + ex.message
            });
        }

        log.debug({
            title: 'Half Day Leave Count',
            details: halfDayLeaveCount
        });

        return halfDayLeaveCount;
    }

    function missedpunchentrytypeload() {
        try {
            var recs = [];
            var filters = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: 'F'
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var customlist_pls_missed_typeSearch = search.create({
                type: 'customlist_pls_missed_type',
                filters: filters,
                columns: columns
            }).run();

            customlist_pls_missed_typeSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "entrytype": result.getValue('name') // name of leave type
                }
                recs.push(rec);
                return true;
            });

            log.debug('recs', JSON.stringify(recs));

            var data = {
                "entrytypes": recs,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('Load Leave Types', 'Load Leave Types' + JSON.stringify(ex));
        }
    }

    function getrequeteddays(dataIn) {
        var totalRequestedDays = '';
        try {
            var customrecord_pls_empleaveapplicationSearch = search.create({
                type: 'customrecord_pls_empleaveapplication',
                filters: [
                    ['custrecord_pls_empla_name', 'anyof', dataIn.userId],
                    'AND',
                    ['custrecord_pls_empla_type', 'anyof', dataIn.leaveId],
                    'AND',
                    ['custrecord_pls_emplastatus', 'noneof', '8', '5'],
                    'AND',
                    ['custrecord_pls_leave_empcalender', 'anyof', 4]
                ],
                columns: [
                    search.createColumn({
                        name: 'custrecord_pls_empla_reqdays',
                        summary: search.Type.SUM
                    })
                ]
            });

            var searchResult = customrecord_pls_empleaveapplicationSearch.run().getRange({
                start: 0,
                end: 1
            });

            if (searchResult.length > 0) {
                totalRequestedDays = searchResult[0].getValue({
                    name: 'custrecord_pls_empla_reqdays',
                    summary: search.Type.SUM
                });
            }
            return totalRequestedDays;

        } catch (ex) {
            log.debug({
                title: 'In getRequestedDays',
                details: 'getRequestedDays: ' + ex
            });
        }
    }


    function clinicpannellist() {
        try {
            var recs = [];
            var filters = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: 'F'
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var customlist_pls_clinic_panelSearch = search.create({
                type: 'customlist_pls_clinic_panel',
                filters: filters,
                columns: columns
            }).run();

            customlist_pls_clinic_panelSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name') // name of leave type
                }
                recs.push(rec);
                return true;
            });

            log.debug('recs', JSON.stringify(recs));

            var data = {
                "clinicpannellists": recs,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('Load clinicpannellist', 'Load clinicpannellist' + JSON.stringify(ex));
        }
    }

    function loadcliniclList(panelid) {

        try {

            panelid = Number(panelid); // convert to number
            log.debug("panelid-exps", panelid);

            var filters = [];
            var columns = [];
            var clinicList = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: 'F'
            }));

            if (panelid === 1) {
                filters.push(search.createFilter({
                    name: 'custrecord_pls_clinic_location',
                    operator: search.Operator.ANYOF,
                    values: 158
                }));
            }
            else if (panelid === 2) {
                filters.push(search.createFilter({
                    name: 'custrecord_pls_clinic_location',
                    operator: search.Operator.ANYOF,
                    values: 197
                }));
            }
            else if (panelid === 3 || panelid === 4) {
                filters.push(search.createFilter({
                    name: 'custrecord_pls_clinic_location',
                    operator: search.Operator.ANYOF,
                    values: 400
                }));
            }

            columns.push(search.createColumn({ name: 'name' }));
            columns.push(search.createColumn({ name: 'internalid' }));

            var clinicSearch = search.create({
                type: 'customrecord_pls_clinic_hospitallist',
                filters: filters,
                columns: columns
            });

            var results = clinicSearch.run().getRange({ start: 0, end: 1000 });

            if (results && results.length > 0) {
                for (var i = 0; i < results.length; i++) {

                    clinicList.push({
                        id: results[i].getValue({ name: 'internalid' }),
                        name: results[i].getValue({ name: 'name' })
                    });

                }
            }

            return {
                cliniclists: clinicList,
                error: null
            };

        } catch (ex) {

            log.error({
                title: "loadClinicList Error",
                details: ex
            });

            return {
                cliniclists: [],
                error: ex
            };
        }
    }

    function DiagnoseList(panelid) {

        try {



            var filters = [];
            var columns = [];
            var Diagnoselists = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: 'F'
            }));



            columns.push(search.createColumn({ name: 'name' }));
            columns.push(search.createColumn({ name: 'internalid' }));

            var diagnoseSearch = search.create({
                type: 'customrecord_pls_leaveapp_diagnose',
                filters: filters,
                columns: columns
            });

            var results = diagnoseSearch.run().getRange({ start: 0, end: 100 });

            if (results && results.length > 0) {
                for (var i = 0; i < results.length; i++) {

                    Diagnoselists.push({
                        id: results[i].getValue({ name: 'internalid' }),
                        name: results[i].getValue({ name: 'name' })
                    });

                }
            }

            return {
                Diagnoselistobj: Diagnoselists,
                error: null
            };

        } catch (ex) {

            log.error({
                title: "loadClinicList Error",
                details: ex
            });

            return {
                cliniclists: [],
                error: ex
            };
        }
    }
    function subloadLeaveTypes(lvttype) {
        try {
            var levaetyypee = lvttype;
            log.debug("levaetyypee", levaetyypee);
            var recs = [];
            var suleavetypelist = search.create({
                type: 'customrecord_pls_sub_leave_type',
                filters: [
                    ['custrecord_pls_parent_leavetype', 'anyof', levaetyypee],
                    'AND',
                    ['isinactive', 'is', 'F']
                ],
                columns: [
                    search.createColumn({ name: 'custrecord_pls_sublvtype' }),
                    search.createColumn({ name: 'internalid' })
                ]
            }).run().getRange({ start: 0, end: 1000 });

            log.debug("suleavetypelist", JSON.stringify(suleavetypelist));
            if (suleavetypelist && suleavetypelist.length > 0) {
                for (var j = 0; j < suleavetypelist.length; j++) {
                    var rec = {
                        "id": suleavetypelist[j].getValue('internalid'),
                        "subleaveType": suleavetypelist[j].getText('custrecord_pls_sublvtype') // name of leave type
                    };
                    recs.push(rec);
                }
            }

            var data = {
                "subleaveTypeList": recs,
                "error": null
            };
            return data;
        } catch (ex) {
            log.debug("Load subLeave Types", "Load subLeave Types: " + ex);
            return { error: ex.message };
        }
    }


    function IndiaTax_list(dataIn) {
        try {

            var recs = [];
            var taxlist = search.create({
                type: 'customlist_pls_investmentrelif1',
                filters: [

                    ['isinactive', 'is', 'F']
                ],
                columns: [
                    search.createColumn({ name: 'name' }),
                    search.createColumn({ name: 'internalid' })//,
                    // search.createColumn({ name: 'custrecord_pls_taxamount' })
                ]
            }).run().getRange({ start: 0, end: 10 });

            if (taxlist && taxlist.length > 0) {
                for (var j = 0; j < taxlist.length; j++) {
                    var rec = {
                        "id": taxlist[j].getValue('internalid'),
                        "name": taxlist[j].getValue('name')//,
                        // "taxamount": taxlist[j].getValue('custrecord_pls_taxamount') // name of leave type
                    };
                    recs.push(rec);
                }
            }

            var data = {
                "Indiataxlist": recs || [],
                "error": null
            };
            return data;
        } catch (ex) {
            log.debug("Load IndiaTax_list", "Load IndiaTax_list: " + ex);
            return { error: ex.message };
        }
    }

    function ListofInvetmentdetail(dataIn) {
        try {

            var recs = [];
            var tax_invest_list = search.create({
                type: 'customlist_pls_investmentdetailslist',
                filters: [

                    ['isinactive', 'is', 'F']
                ],
                columns: [
                    search.createColumn({ name: 'name' }),
                    search.createColumn({ name: 'internalid' })

                ]
            }).run().getRange({ start: 0, end: 100 });

            if (tax_invest_list && tax_invest_list.length > 0) {
                for (var j = 0; j < tax_invest_list.length; j++) {
                    var rec = {
                        "id": tax_invest_list[j].getValue('internalid'),
                        "name": tax_invest_list[j].getValue('name'),

                    };
                    recs.push(rec);
                }
            }

            var data = {
                "Indiatax_invest_list": recs || [],
                "error": null
            };
            return data;
        } catch (ex) {
            log.debug("Load ListofInvetmentdetail", "Load ListofInvetmentdetail: " + ex);
            return { error: ex.message };
        }
    }
    function ListofCategory(dataIn) {
        try {
            var column1 = [],
                filter = [],
                CategoryList = [],
                columnCount = 0;

            filter[0] = search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: 'F'
            });

            filter[1] = search.createFilter({
                name: 'subsidiary',
                operator: search.Operator.IS,
                values: dataIn.hhdSubsidiaryValue
            });

            filter[2] = search.createFilter({
                name: 'custrecord_pls_displayiness',
                operator: search.Operator.IS,
                values: 'T'
            });
            filter[3] = search.createFilter({
                name: 'cseg1',
                operator: search.Operator.IS,
                values: dataIn.hhdempsegment
            });

            column1[columnCount++] = search.createColumn({
                name: 'name'
            });

            column1[columnCount++] = search.createColumn({
                name: 'internalid'
            });

            column1[columnCount++] = search.createColumn({
                name: 'account'
            });
            column1[columnCount++] = search.createColumn({
                name: 'custrecord_pls_dispnameess'
            });

            var Category = search.create({
                type: 'expensecategory',
                filters: filter,
                columns: column1
            }).run().getRange({ start: 0, end: 1000 }); // Adjust the range as needed

            for (var l in Category) {
                var recs = {
                    "id": Category[l].getValue({ name: 'internalid' }),
                    "name": Category[l].getValue({ name: 'name' }),
                    "expenseacctname": Category[l].getText({ name: 'account' })
                };
                CategoryList.push(recs);
            }

            var data = {
                "CategoryList": CategoryList,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error({
                title: "ListofCategory",
                details: "ListofCategory" + ex
            });
        }
    }

    function ListofCurrency(dataIn) {
        try {
            var filters = [
                ['isinactive', 'is', 'F']
            ];
            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var currencySearch = search.create({
                type: 'currency',
                filters: filters,
                columns: columns
            });

            var currencySearchResults = currencySearch.run();
            var currencyList = [];

            currencySearchResults.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                currencyList.push(rec);
                return true;
            });

            var data = {
                "CurrencyList": currencyList,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('ListofCurrency', ex);
        }
    }

    function GetCustomerList(dataIn) {
        try {
            var customerSearch = search.create({
                type: 'job',
                filters: [
                    ['isinactive', 'is', 'F']
                ],
                columns: [
                    search.createColumn({ name: 'internalid' }),
                    search.createColumn({ name: 'companyname' }),
                    search.createColumn({ name: 'customer' })
                ]
            });

            var CustomerList = [];

            customerSearch.run().each(function (result) {
                var rec = {
                    "id": result.getValue({ name: 'internalid' }),
                    "name": result.getValue({ name: 'companyname' })
                };
                CustomerList.push(rec);
                return true;
            });

            var data = {
                "CustomerList": CustomerList,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error({
                title: "GetCustomerList",
                details: "Error in GetCustomerList: " + ex
            });
        }
    }
    // function getemplistforexpensewithoutusingfilter(dataIn) {
    //     var employeeList = [];
    //     var filters = [
    //         ['isinactive', 'is', 'F']
    //     ];
    //     var columns = [
    //         search.createColumn({
    //             name: 'internalid'
    //         }),
    //         search.createColumn({
    //             name: 'entityid'
    //         }),
    //         // search.createColumn({
    //         //     name: 'firstname'
    //         // }),
    //         // search.createColumn({
    //         //     name: 'lastname'
    //         // })
    //     ];

    //     var results = search.create({
    //         type: search.Type.EMPLOYEE,
    //         filters: filters,
    //         columns: columns
    //     }).run();

    //     var employeeSearch = results.getRange({
    //         start: 0,
    //         end: 1000
    //     });

    //     while (results.length == 1000) {
    //         var lastId = employeeSearch[employeeSearch.length - 1].getValue('internalid');
    //         filters.push(['internalidnumber', 'greaterthan', lastId]);
    //         results = search.create({
    //             type: search.Type.EMPLOYEE,
    //             filters: filters,
    //             columns: columns
    //         }).run();
    //         employeeSearch = employeeSearch.concat(results.getRange({
    //             start: 0,
    //             end: 1000
    //         }));
    //     }

    //     if (employeeSearch.length > 0) {
    //         employeeSearch.forEach(function (result) {
    //             var getResultArr = {
    //                 "id": result.getValue("internalid"),
    //                 "name": result.getValue('entityid') // + " " + result.getValue('firstname') + " " + result.getValue('lastname')
    //             };
    //             employeeList.push(getResultArr);
    //         }); // Added missing closing parenthesis
    //     }

    //     var data = {
    //         "employeeList": employeeList
    //     };
    //     return data;
    // }
    function getemplistforexpensewithoutusingfilter() {

        var employeeList = [];
        var maxLimit = 4000;
        var totalFetched = 0;

        var employeeSearch = search.create({
            type: search.Type.EMPLOYEE,
            filters: [['isinactive', 'is', 'F'],
                'AND',
            ['subsidiary', 'anyof', ['1', '2']]],
            columns: [
                search.createColumn({ name: 'internalid' }),
                search.createColumn({ name: 'entityid' }),
                search.createColumn({ name: 'firstname' }),
                search.createColumn({ name: 'lastname' })
            ]
        });

        var pagedData = employeeSearch.runPaged({
            pageSize: 1000
        });

        pagedData.pageRanges.forEach(function (pageRange) {
            if (totalFetched >= maxLimit) return;

            var page = pagedData.fetch({ index: pageRange.index });
            page.data.forEach(function (result) {
                if (totalFetched >= maxLimit) return;

                employeeList.push({
                    id: result.getValue('internalid'),
                    name: result.getValue('entityid') + " " + result.getValue('firstname') + " " + result.getValue('lastname')
                });

                totalFetched++;
            });
        });

        return {
            employeeList: employeeList
        };
    }
    function getemplistforexpense(dataIn) {
        var employeeList = [];
        var filters = [];
        var columns = [];
        var recs = [];
        filters.push(search.createFilter({
            name: 'isinactive',
            operator: search.Operator.IS,
            values: 'F' // 'F' means "False", i.e., active employees only
        }));
        // Apply filters based on EmplistLeave
        if (dataIn.EmplistLeave === 'EmplistLeave') {
            filters.push(search.createFilter({
                name: 'supervisor',
                operator: search.Operator.IS,
                values: dataIn.userId
            }));
        } else {
            filters.push(search.createFilter({
                name: 'approver',
                operator: search.Operator.IS,
                values: dataIn.userId
            }));
        }
        columns.push(search.createColumn({ name: 'internalid' }));
        columns.push(search.createColumn({ name: 'firstname', sort: search.Sort.ASC }));
        columns.push(search.createColumn({ name: 'entityid' }));
        columns.push(search.createColumn({ name: 'lastname' }));
        var results = search.create({
            type: search.Type.EMPLOYEE,
            filters: filters,
            columns: columns
        }).run();

        var employeeSearch = results.getRange({
            start: 0,
            end: 1000
        });

        while (results.length == 1000) {
            var lastId = employeeSearch[employeeSearch.length - 1].getValue('internalid');
            filters.push(['internalidnumber', 'greaterthan', lastId]);
            results = search.create({
                type: search.Type.EMPLOYEE,
                filters: filters,
                columns: columns
            }).run();
            employeeSearch = employeeSearch.concat(results.getRange({
                start: 0,
                end: 1000
            }));
        }

        if (employeeSearch.length > 0) {
            employeeSearch.forEach(function (result) {
                var getResultArr = {
                    "id": result.getValue("internalid"),
                    "name": result.getValue('entityid')// + " " + result.getValue('firstname')// + " " + result.getValue('lastname')
                };
                employeeList.push(getResultArr);
            }); // Added missing closing parenthesis
        }

        var data = {
            "employeeList": employeeList
        };
        return data;
    }

    function getemplistforself(dataIn) {
        var employeeList = [];
        var filters = [];
        var columns = [];
        var recs = [];
        filters.push(search.createFilter({
            name: 'isinactive',
            operator: search.Operator.IS,
            values: 'F' // 'F' means "False", i.e., active employees only
        }));
        filters.push(search.createFilter({
            name: 'internalid',
            operator: search.Operator.IS,
            values: dataIn.userId
        }));

        columns.push(search.createColumn({ name: 'internalid' }));
        columns.push(search.createColumn({ name: 'firstname', sort: search.Sort.ASC }));
        columns.push(search.createColumn({ name: 'entityid' }));
        columns.push(search.createColumn({ name: 'lastname' }));
        var results = search.create({
            type: search.Type.EMPLOYEE,
            filters: filters,
            columns: columns
        }).run();

        var employeeSearch = results.getRange({
            start: 0,
            end: 1
        });



        if (employeeSearch.length > 0) {
            employeeSearch.forEach(function (result) {
                var getResultArr = {
                    "id": result.getValue("internalid"),
                    "name": result.getValue('entityid') + " " + result.getValue('firstname') + " " + result.getValue('lastname')
                };
                employeeList.push(getResultArr);
            }); // Added missing closing parenthesis
        }

        var data = {
            "employeeList": employeeList
        };
        return data;
    }


    function get_tax_year_list(dataIn) {
        var taxyearslist = [];
        var filters = [];
        var columns = [];

        filters.push(search.createFilter({
            name: 'isinactive',
            operator: search.Operator.IS,
            values: 'F' // 'F' means "False", i.e., active employees only
        }));
        filters.push(search.createFilter({
            name: 'custrecord_plsfinancialcalendar',
            operator: search.Operator.IS,
            values: 'T'
        }));

        columns.push(search.createColumn({ name: 'internalid', sort: search.Sort.DESC }));
        columns.push(search.createColumn({ name: 'name', }));

        var results = search.create({
            type: "customrecord_pls_leavepaycalender",
            filters: filters,
            columns: columns
        }).run();

        var yearlist = results.getRange({
            start: 0,
            end: 10
        });



        if (yearlist.length > 0) {
            yearlist.forEach(function (result) {
                var getResultArr = {
                    "id": result.getValue("internalid"),
                    "name": result.getValue('name')
                };
                taxyearslist.push(getResultArr);
            }); // Added missing closing parenthesis
        }

        var data = {
            "taxyears": taxyearslist
        };
        return data;
    }


    function getYearList(dataIn) {

        var getYearListRecs = [];
        var columns = [];

        // columns.push(search.createColumn({ name: 'name', sort: search.Sort.ASC }));
        // columns.push(search.createColumn({ name: 'internalid' }));

        // var yearListSearch = search.create({
        //     type: 'customrecord_pls_year',
        //     columns: columns
        // });

        // CR 22-08-2025 start
        var empFields = search.lookupFields({
            type: 'employee',
            id: dataIn.userId,
            columns: ['custentity_plsfinancialcalendar']
        });

        var emppaycalRec = (empFields.custentity_plsfinancialcalendar &&
            empFields.custentity_plsfinancialcalendar.length)
            ? empFields.custentity_plsfinancialcalendar[0].value
            : null;

        var payCalFields = search.lookupFields({
            type: 'customrecord_pls_leavepaycalender',
            id: emppaycalRec,
            columns: ['custrecord_pls_calend_year']
        });

        var payYearId = (payCalFields.custrecord_pls_calend_year &&
            payCalFields.custrecord_pls_calend_year.length)
            ? payCalFields.custrecord_pls_calend_year[0].value
            : null;

        var yearListSearch = search.create({
            type: 'customrecord_pls_year',
            filters: [
                ['internalid', 'anyof', payYearId],
                'AND',
                ['isinactive', 'is', 'F']
            ],
            columns: [
                search.createColumn({ name: 'name', sort: search.Sort.ASC }),
                search.createColumn({ name: 'internalid' })
            ]
        });
        // CR 22-08-2025 end
        var yearListResult = yearListSearch.run().getRange({ start: 0, end: 1000 });

        if (yearListResult && yearListResult.length > 0) {
            for (var j = 0; j < yearListResult.length; j++) {
                var getResultArr = {
                    "yearId": yearListResult[j].getValue({ name: 'internalid' }), //year eg 2019 2020
                    "yearName": yearListResult[j].getValue({ name: 'name' }) //month id eg 49, 112
                };
                getYearListRecs.push(getResultArr);
            }
        }

        var data = {
            "YearList": getYearListRecs
        };
        return data;
    }
    function getShiftListbydate(dataIn) {
        var shiftList = [];

        var filter = [
            ["custrecord_pls_dutyroster_employee", "anyOf", dataIn.userId],
            "AND",
            ["custrecord_pls_duty_day", "on", "today"],
            "AND",
            ["isinactive", "is", "F"]
        ];

        var columns = [
            search.createColumn({
                name: "internalid",
                sort: search.Sort.ASC,
                label: "Internal ID"
            }),
            search.createColumn({
                name: "custrecord_pls_shift",
                sort: search.Sort.ASC,
                label: "Shift"
            }),
            search.createColumn({
                name: "custrecord_pls_shift_scheduledin",
                join: "CUSTRECORD_PLS_SHIFT",
                label: "Scheduled In"
            }),
            search.createColumn({
                name: "custrecord_pls_shift_schedulout",
                join: "CUSTRECORD_PLS_SHIFT",
                label: "Scheduled Out"
            })
        ];

        var customrecord_pls_shiftmasterSearch = search.create({
            type: 'customrecord_pls_dutyroster_schedule',
            filters: filter,
            columns: columns
        });

        var searchResult = customrecord_pls_shiftmasterSearch.run();
        var searchResultRange = searchResult.getRange(0, 100);

        log.debug("shiftbasedondate", JSON.stringify(searchResultRange));
        var searchResultRange = [];
        if (searchResultRange.length > 0) {
            for (var j = 0; j < searchResultRange.length; j++) {
                var getResultArr = {
                    "id": searchResultRange[j].getValue("internalid"),
                    "name": searchResultRange[j].getText("custrecord_pls_shift") + " (" + searchResultRange[j].getValue("custrecord_pls_shift_scheduledin") + "-" + searchResultRange[j].getValue("custrecord_pls_shift_schedulout") + ")"
                }
                shiftList.push(getResultArr);
            }
        } else {
            var employeeSearch = search.create({
                type: search.Type.EMPLOYEE,
                filters: [
                    ["internalid", "anyOf", dataIn.userId]
                ],
                columns: [
                    search.createColumn({
                        name: "custentity_pls_emp_workingshift",
                        label: "Working Shift"
                    }),
                    search.createColumn({
                        name: "custrecord_pls_shift_scheduledin",
                        join: "CUSTENTITY_PLS_EMP_WORKINGSHIFT",
                        label: "Scheduled In"
                    }),
                    search.createColumn({
                        name: "custrecord_pls_shift_schedulout",
                        join: "CUSTENTITY_PLS_EMP_WORKINGSHIFT",
                        label: "Scheduled Out"
                    })
                ]
            });

            var employeeSearchResult = employeeSearch.run();
            var employeeSearchResultRange = employeeSearchResult.getRange(0, 100);

            log.debug("employeeSearch", JSON.stringify(employeeSearchResultRange));

            if (employeeSearchResultRange.length > 0) {
                for (var e = 0; e < employeeSearchResultRange.length; e++) {
                    var sheduleIn = employeeSearchResultRange[e].getValue("custrecord_pls_shift_scheduledin");
                    log.debug("sheduleIn", sheduleIn);
                    var sheduleOut = employeeSearchResultRange[e].getValue("custrecord_pls_shift_schedulout");
                    log.debug("sheduleOut", sheduleOut);
                    var getResultArr = {
                        "id": employeeSearchResultRange[e].getValue('custentity_pls_emp_workingshift'),
                        "name": employeeSearchResultRange[e].getText('custentity_pls_emp_workingshift')
                    }
                    shiftList.push(getResultArr);
                }
            }
        }

        var data = {
            "shiftList": shiftList
        };
        log.debug("data1", JSON.stringify(data))
        return data;
    }

    function getShiftList() {
        try {
            var filters = [];
            var columns = [];
            var shiftList = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            columns = [
                search.createColumn({
                    name: 'internalid'
                }),
                search.createColumn({
                    name: 'name'
                })

            ];

            var result_list = search.create({
                type: 'customrecord_pls_shiftmaster',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')

                }
                shiftList.push(rec);
                return true;
            });

            var data = {
                "shiftList": shiftList,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('getShiftList', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }

    function indtaxregimelist() {
        try {
            var filters = [];
            var columns = [];
            var regemilist = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            columns = [
                search.createColumn({
                    name: 'internalid'
                }),
                search.createColumn({
                    name: 'name'
                })

            ];

            var result_list = search.create({
                type: 'customlist_pls_taxregime_list',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')

                }
                regemilist.push(rec);
                return true;
            });

            var data = {
                "regimelist": regemilist,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('getShiftList', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }



    function itdecyearlist(dataIn) {
        try {
            var filters = [];
            var columns = [];
            var ityearlist = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            columns = [
                search.createColumn({
                    name: 'internalid'
                }),
                search.createColumn({
                    name: 'name'
                })

            ];

            var result_list = search.create({
                type: 'customrecord_pls_year',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')

                }
                ityearlist.push(rec);
                return true;
            });

            var data = {
                "ityearlist": ityearlist,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('getShiftList', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }


    function ListofDepartment(dataIn) {
        try {
            var filter = [];
            var columns = [];
            var departmentList = [];
            filter.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            if (dataIn && dataIn.hhdSubsidiaryValue) {
                filter.push(search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: [dataIn.hhdSubsidiaryValue]
                }));
            }


            columns.push(search.createColumn({
                name: 'name'
            }));
            columns.push(search.createColumn({
                name: 'internalid'
            }));
            var departmentSearch = search.create({
                type: search.Type.DEPARTMENT,
                filters: filter,
                columns: columns
            });
            var departmentSearchResult = departmentSearch.run();
            var departmentSearchResultRange = departmentSearchResult.getRange({
                start: 0,
                end: 1000
            });
            departmentSearchResultRange.forEach(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                departmentList.push(rec)
            });

            var data = {
                "DepartmentList": departmentList,
                "error": null

            };
            return data;
        } catch (ex) {
            log.error('ListofDepartment', 'ListofDepartment' + ex);
        }
    }

    function ListofLocation(dataIn) {
        try {
            var filter = [];
            var columns = [];
            var locationList = [];
            filter.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));
            columns.push(search.createColumn({
                name: 'name'
            }));
            columns.push(search.createColumn({
                name: 'internalid'
            }));
            var locationSearch = search.create({
                type: search.Type.LOCATION,
                filters: filter,
                columns: columns
            });
            var locationSearchResult = locationSearch.run();
            var locationSearchResultRange = locationSearchResult.getRange({
                start: 0,
                end: 1000
            });
            locationSearchResultRange.forEach(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                locationList.push(rec)
            });

            var data = {
                "LocList": locationList,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('ListofLocation', 'ListofLocation' + ex);
        }
    }

    function loadEmployeeSuperviserList(dataIn) {
        try {
            var filter = search.createFilter({
                name: 'supervisor',
                operator: search.Operator.ANYOF,
                values: [dataIn.userId]
            });
            var columns = [
                search.createColumn({
                    name: 'entityid'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];
            var employeeSearch = search.create({
                type: search.Type.EMPLOYEE,
                filters: [filter],
                columns: columns
            });
            var employeeSearchResult = employeeSearch.run();
            var employeeSearchResultRange = employeeSearchResult.getRange({
                start: 0,
                end: 1000
            });
            var recs = employeeSearchResultRange.map(function (result, index) {
                return {
                    "cnt": index,
                    "id": result.getValue('internalid'),
                    "name": result.getValue('entityid')
                };
            });

            var data = {
                "employeeSupList": recs,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('loadEmployeeSuperviserList', 'loadEmployeeSuperviserList' + ex);
        }
    }

    function ListofGender(dataIn) {
        try {

            GenderList = [{
                "id": "f",
                "name": "Female"
            }, {
                "id": "m",
                "name": "Male"
            }
            ];

            var data = {
                "GenderList": GenderList,
                "error": null
            };
            return data;
        } catch (ex) {
            nlapiLogExecution("ERROR", "ListofGender", "ListofGender" + ex);
        }
    }
    function ListofMaritalStatus(dataIn) {
        try {

            MaritalStatusList = [{
                "id": "3",
                "name": "Single"
            }, {
                "id": "1",
                "name": "Married"
            }, {
                "id": "4",
                "name": "Divorces"
            }, {
                "id": "5",
                "name": "Widower"
            }, {
                "id": "2",
                "name": "Widow"
            }, {
                "id": "6",
                "name": "Separated"
            }
            ];

            var data = {
                "MaritalStatusList": MaritalStatusList,
                "error": null
            };
            return data;
        } catch (ex) {
            nlapiLogExecution("ERROR", "ListofMaritalStatus", "ListofMaritalStatus" + ex);
        }
    }
    function ListofYesNo(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var ListofYesNoSearch = search.create({
                type: 'customlist_yesno',
                filters: filter,
                columns: columns
            }).run();

            var YesNoList = [];
            ListofYesNoSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                YesNoList.push(rec);
                return true;
            });

            var data = {
                "YesNoList": YesNoList,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('ListofYesNo', 'ListofYesNo' + ex);
        }
    }
    function ListofApprover(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'firstname'
                }),
                search.createColumn({
                    name: 'lastname'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var ApproverSearch = search.create({
                type: search.Type.EMPLOYEE,
                filters: filter,
                columns: columns
            }).run();

            var ApproverList = [];
            ApproverSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('firstname') + ' ' + result.getValue('lastname')
                }
                ApproverList.push(rec);
                return true;
            });

            var data = {
                "approverlist": ApproverList,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('ListofApprover', 'ListofApprover' + ex);
        }
    }

    function ListofLannguage(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: false
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var languageslistSearch = search.create({
                type: 'customlist_pls_languageslist',
                filters: filter,
                columns: columns
            }).run();

            var languageslist = [];
            languageslistSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                languageslist.push(rec);
                return true;
            });

            var data = {
                "languageslist": languageslist,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('List of Language', 'List of Language' + ex);
        }
    }

    function ListofLangLevel(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                }).sort()
            ];

            var LangLevellistSearch = search.create({
                type: 'customlist_pls_profelevel',
                filters: filter,
                columns: columns
            }).run();

            var LangLevellist = [];
            LangLevellistSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                LangLevellist.push(rec);
                return true;
            });

            var data = {
                "LangLevellist": LangLevellist,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('List of Lang Level', 'List of Lang Level' + ex);
        }
    }
    function ListofLangStatus(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var LangStatuslistSearch = search.create({
                type: 'customlist_pls_knowledge_status',
                filters: filter,
                columns: columns
            }).run();

            var LangStatuslist = [];
            LangStatuslistSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                LangStatuslist.push(rec);
                return true;
            });

            var data = {
                "LangStatuslist": LangStatuslist,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('List of Lang Status', 'List of Lang Status' + ex);
        }
    }
    function Listofcustentity_pls_emppreferredcountry(dataIn) {
        try {
            var custentity_pls_emppreferredcountrylist = [{
                "id": "1",
                "name": 'Andorra'
            }, {
                "id": "2",
                "name": 'United Arab Emirates'
            }, {
                "id": "3",
                "name": 'Afghanistan'
            }, {
                "id": "4",
                "name": 'Antigua and Barbuda'
            }, {
                "id": "5",
                "name": 'Anguilla'
            }, {
                "id": "6",
                "name": 'Albania'
            }, {
                "id": "7",
                "name": 'Armenia'
            }, {
                "id": "8",
                "name": 'Angola'
            }, {
                "id": "9",
                "name": 'Antarctica'
            }, {
                "id": "10",
                "name": 'Argentina'
            }, {
                "id": "11",
                "name": 'American Samoa'
            }, {
                "id": "12",
                "name": 'Austria'
            }, {
                "id": "13",
                "name": 'Australia'
            }, {
                "id": "14",
                "name": 'Aruba'
            }, {
                "id": "15",
                "name": 'Aland Islands'
            }, {
                "id": "16",
                "name": 'Azerbaijan'
            }, {
                "id": "17",
                "name": 'Bosnia and Herzegovina'
            }, {
                "id": "18",
                "name": 'Barbados'
            }, {
                "id": "19",
                "name": 'Bangladesh'
            }, {
                "id": "20",
                "name": 'Belgium'
            }, {
                "id": "21",
                "name": 'Burkina Faso'
            }, {
                "id": "22",
                "name": 'Bulgaria'
            }, {
                "id": "23",
                "name": 'Bahrain'
            }, {
                "id": "24",
                "name": 'Burundi'
            }, {
                "id": "25",
                "name": 'Benin'
            }, {
                "id": "26",
                "name": 'Saint Barth�lemy'
            }, {
                "id": "27",
                "name": 'Bermuda'
            }, {
                "id": "28",
                "name": 'Brunei Darrussalam'
            }, {
                "id": "29",
                "name": 'Bolivia'
            }, {
                "id": "30",
                "name": 'Bonaire Saint Eustatius and Saba'
            }, {
                "id": "31",
                "name": 'Brazil'
            }, {
                "id": "32",
                "name": 'Bahamas'
            }, {
                "id": "33",
                "name": 'Bhutan'
            }, {
                "id": "34",
                "name": 'Bouvet Island'
            }, {
                "id": "35",
                "name": 'Botswana'
            }, {
                "id": "36",
                "name": 'Belarus'
            }, {
                "id": "37",
                "name": 'Belize'
            }, {
                "id": "38",
                "name": 'Canada'
            }, {
                "id": "39",
                "name": 'Cocos (Keeling) Islands'
            }, {
                "id": "40",
                "name": 'Congo Democratic People\'s Republic'
            }, {
                "id": "41",
                "name": 'Central African Republic'
            }, {
                "id": "42",
                "name": 'Congo Republic of'
            }, {
                "id": "43",
                "name": 'Switzerland'
            }, {
                "id": "44",
                "name": 'Cote d\'Ivoire'
            }, {
                "id": "45",
                "name": 'Cook Islands'
            }, {
                "id": "46",
                "name": 'Chile'
            }, {
                "id": "47",
                "name": 'Cameroon'
            }, {
                "id": "48",
                "name": 'China'
            }, {
                "id": "49",
                "name": 'Colombia'
            }, {
                "id": "50",
                "name": ' Costa Rica'
            }, {
                "id": "51",
                "name": 'Cuba'
            }, {
                "id": "52",
                "name": 'Cape Verde'
            }, {
                "id": "53",
                "name": 'Curacao'
            }, {
                "id": "54",
                "name": 'Christmas Island'
            }, {
                "id": "55",
                "name": 'Cyprus'
            }, {
                "id": "56",
                "name": 'Czech Republic'
            }, {
                "id": "57",
                "name": 'Germany'
            }, {
                "id": "58",
                "name": 'Djibouti'
            }, {
                "id": "59",
                "name": 'Denmark'
            }, {
                "id": "60",
                "name": 'Dominica'
            }, {
                "id": "61",
                "name": 'Dominican Republic'
            }, {
                "id": "62",
                "name": 'Algeria'
            }, {
                "id": "63",
                "name": 'Ceuta and Melilla'
            }, {
                "id": "64",
                "name": 'Ecuador'
            }, {
                "id": "65",
                "name": 'Estonia'
            }, {
                "id": "66",
                "name": 'Egypt'
            }, {
                "id": "67",
                "name": 'Western Sahara'
            }, {
                "id": "68",
                "name": 'Eritrea'
            }, {
                "id": "69",
                "name": 'Spain'
            }, {
                "id": "70",
                "name": 'Ethiopia'
            }, {
                "id": "71",
                "name": 'Finland'
            }, {
                "id": "72",
                "name": 'Fiji'
            }, {
                "id": "73",
                "name": 'Falkland Islands'
            }, {
                "id": "74",
                "name": 'Micronesia Federal State of'
            }, {
                "id": "75",
                "name": 'Faroe Islands'
            }, {
                "id": "76",
                "name": 'France'
            }, {
                "id": "77",
                "name": 'Gabon'
            }, {
                "id": "78",
                "name": 'United Kingdom (GB)'
            }, {
                "id": "79",
                "name": 'Grenada'
            }, {
                "id": "80",
                "name": 'Georgia'
            }, {
                "id": "81",
                "name": 'French Guiana'
            }, {
                "id": "82",
                "name": 'Guernsey'
            }, {
                "id": "83",
                "name": 'Ghana'
            }, {
                "id": "84",
                "name": 'Gibraltar'
            }, {
                "id": "85",
                "name": 'Greenland'
            }, {
                "id": "86",
                "name": 'Gambia'
            }, {
                "id": "87",
                "name": 'Guinea'
            }, {
                "id": "88",
                "name": 'Guadeloupe'
            }, {
                "id": "89",
                "name": 'Equatorial Guinea'
            }, {
                "id": "90",
                "name": 'Greece'
            }, {
                "id": "91",
                "name": 'South Georgia'
            }, {
                "id": "92",
                "name": 'Guatemala'
            }, {
                "id": "93",
                "name": 'Guam'
            }, {
                "id": "94",
                "name": 'Guinea-Bissau'
            }, {
                "id": "95",
                "name": 'Guyana'
            }, {
                "id": "96",
                "name": 'Hong Kong'
            }, {
                "id": "97",
                "name": 'Heard and McDonald Islands'
            }, {
                "id": "98",
                "name": 'Honduras'
            }, {
                "id": "99",
                "name": 'Croatia/Hrvatska'
            }, {
                "id": "100",
                "name": 'Haiti'
            }, {
                "id": "101",
                "name": 'Hungary'
            }, {
                "id": "102",
                "name": 'Canary Islands'
            }, {
                "id": "103",
                "name": 'Indonesia'
            }, {
                "id": "104",
                "name": 'Ireland'
            }, {
                "id": "105",
                "name": 'Israel'
            }, {
                " id": "106",
                "name": 'Isle of Man'
            }, {
                "id": "107",
                "name": 'India'
            }, {
                "id": "108",
                "name": 'British Indian Ocean Territory'
            }, {
                "id": "109",
                "name": 'Iraq'
            }, {
                "id": "110",
                "name": 'Iran (Islamic Republic of)'
            }, {
                "id": "111",
                "name": 'Iceland'
            }, {
                "id": "112",
                "name": 'Italy'
            }, {
                "id": "113",
                "name": 'Jersey'
            }, {
                "id": "114",
                "name": 'Jamaica'
            }, {
                "id": "115",
                "name": 'Jordan'
            }, {
                "id": "116",
                "name": 'Japan'
            }, {
                "id": "117",
                "name": 'Kenya'
            }, {
                "id": "118",
                "name": 'Kyrgyzstan'
            }, {
                "id": "119",
                "name": 'Cambodia'
            }, {
                "id": "120",
                "name": 'Kiribati'
            }, {
                "id": "121",
                "name": 'Comoros'
            }, {
                "id": "122",
                "name": 'Saint Kitts and Nevis'
            }, {
                "id": "123",
                "name": 'Korea Democratic People\'s Republic'
            }, {
                "id": "124",
                "name": 'Korea Republic of'
            }, {
                "id": "125",
                "name": 'Kuwait'
            }, {
                "id": "126",
                "name": 'Cayman Islands'
            }, {
                "id": "127",
                "name": 'Kazakhstan'
            }, {
                "id": "128",
                "name": 'Lao People\'s Democratic Republic'
            }, {
                "id": "129",
                "name": 'Lebanon'
            }, {
                "id": "130",
                "name": 'Saint Lucia'
            }, {
                "id": "131",
                "name": 'Liechtenstein'
            }, {
                "id": "132",
                "name": 'Sri Lanka'
            }, {
                "id": "133",
                "name": 'Liberia'
            }, {
                "id": "134",
                "name": 'Lesotho'
            }, {
                "id": "135",
                "name": 'Lithuania'
            }, {
                "id": "136",
                "name": 'Luxembourg'
            }, {
                "id": "137",
                "name": 'Latvia'
            }, {
                "id": "138",
                "name": 'Libyan Arab Jamahiriya'
            }, {
                "id": "139",
                "name": 'Morocco'
            }, {
                "id": "140",
                "name": 'Monaco'
            }, {
                "id": "141",
                "name": 'Moldova Republic of'
            }, {
                "id": "142",
                "name": 'Montenegro'
            }, {
                "id": "143",
                "name": 'Saint Martin'
            }, {
                "id": "144",
                "name": 'Madagascar'
            }, {
                "id": "145",
                "name": 'Marshall Islands'
            }, {
                "id": "146",
                "name": 'Macedonia'
            }, {
                "id": "147",
                "name": 'Mali'
            }, {
                "id": "148",
                "name": 'Myanmar'
            }, {
                "id": "149",
                "name": 'Mongolia'
            }, {
                "id": "150",
                "name": 'Macau'
            }, {
                "id": "151",
                "name": 'Northern Mariana Islands'
            }, {
                "id": "152",
                "name": 'Martinique'
            }, {
                "id": "153",
                "name": 'Mauritania'
            }, {
                "id": "154",
                "name": 'Montserrat'
            }, {
                "id": "155",
                "name": 'Malta'
            }, {
                "id": "156",
                "name": 'Mauritius'
            }, {
                "id": "157",
                "name": 'Maldives'
            }, {
                "id": "158",
                "name": 'Malawi'
            }, {
                "id": "159",
                "name": 'Mexico'
            }, {
                "id": "160",
                "name": 'Malaysia'
            },
            {
                "id": "161",
                "name": 'Mozambique'
            }, {
                "id": "162",
                "name": 'Namibia'
            }, {
                "id": "163",
                "name": 'New Caledonia'
            }, {
                "id": "164",
                "name": 'Niger'
            }, {
                "id": "165",
                "name": 'Norfolk Island'
            }, {
                "id": "166",
                "name": 'Nigeria'
            }, {
                "id": "167",
                "name": 'Nicaragua'
            }, {
                "id": "168",
                "name": 'Netherlands'
            }, {
                "id": "169",
                "name": 'Norway'
            }, {
                "id": "170",
                "name": 'Nepal'
            }, {
                "id": "171",
                "name": 'Nauru'
            }, {
                "id": "172",
                "name": 'Niue'
            }, {
                "id": "173",
                "name": 'New Zealand'
            }, {
                "id": "174",
                "name": 'Oman'
            }, {
                "id": "175",
                "name": 'Panama'
            }, {
                "id": "176",
                "name": 'Peru'
            }, {
                "id": "177",
                "name": 'French Polynesia'
            }, {
                "id": "178",
                "name": 'Papua New Guinea'
            }, {
                "id": "179",
                "name": 'Philippines'
            }, {
                "id": "180",
                "name": 'Pakistan'
            }, {
                "id": "181",
                "name": 'Poland'
            }, {
                "id": "182",
                "name": 'St. Pierre and Miquelon'
            }, {
                "id": "183",
                "name": 'Pitcairn Island'
            }, {
                "id": "184",
                "name": 'Puerto Rico'
            }, {
                "id": "185",
                "name": 'Palestinian Territories'
            }, {
                "id": "186",
                "name": 'Portugal'
            }, {
                "id": "187",
                "name": 'Palau'
            }, {
                "id": "188",
                "name": 'Paraguay'
            }, {
                "id": "189",
                "name": 'Qatar'
            }, {
                "id": "190",
                "name": 'Reunion Island'
            }, {
                "id": "191",
                "name": 'Romania'
            }, {
                "id": "192",
                "name": 'Serbia'
            }, {
                "id": "193",
                "name": 'Russian Federation'
            }, {
                "id": "194",
                "name": 'Rwanda'
            }, {
                "id": "195",
                "name": 'Saudi Arabia'
            }, {
                "id": "196",
                "name": 'Solomon Islands'
            }, {
                "id": "197",
                "name": 'Seychelles'
            }, {
                "id": "198",
                "name": 'Sudan'
            }, {
                "id": "199",
                "name": 'Sweden'
            }, {
                "id": "200",
                "name": 'Singapore'
            }, {
                "id": "201",
                "name": 'Saint Helena'
            }, {
                "id": "202",
                "name": 'Slovenia'
            }, {
                "id": "203",
                "name": 'Svalbard and Jan Mayen Islands'
            }, {
                "id": "204",
                "name": 'Slovak Republic'
            }, {
                "id": "205",
                "name": 'Sierra Leone'
            }, {
                "id": "206",
                "name": 'San Marino'
            }, {
                "id": "207",
                "name": 'Senegal'
            }, {
                "id": "208",
                "name": 'Somalia'
            }, {
                "id": "209",
                "name": 'Suriname'
            }, {
                "id": "210",
                "name": 'South Sudan'
            }, {
                "id": "211",
                "name": 'Sao Tome and Principe'
            }, {
                "id": "212",
                "name": 'El Salvador'
            }, {
                "id": "213",
                "name": 'Sint Maarten'
            }, {
                "id": "214",
                "name": 'Syrian Arab Republic'
            }, {
                "id": "215",
                "name": 'Sw aziland'
            }, {
                "id": "216",
                "name": 'Turks and Caicos Islands'
            }, {
                "id": "217",
                "name": 'Chad'
            }, {
                "id": "218",
                "name": 'French Southern Territories'
            }, {
                "id": "219",
                "name": 'Togo'
            }, {
                "id": "220",
                "name": 'Thailand'
            }, {
                "id": "221",
                "name": 'Tajikistan'
            }, {
                "id": "222",
                "name": 'Tokelau'
            }, {
                "id": "223",
                "name": 'Turkmenistan'
            }, {
                "id": "224",
                "name": 'Tunisia'
            }, {
                "id": "225",
                "name": 'Tonga'
            }, {
                "id": "226",
                "name": 'East Timor'
            }, {
                "id": "227",
                "name": 'Turkey'
            }, {
                "id": "228",
                "name": 'Trinidad and Tobago'
            }, {
                "id": "229",
                "name": 'Tuvalu'
            }, {
                "id": "230",
                "name": 'Taiwan'
            }, {
                "id": "231",
                "name": 'Tanzania'
            }, {
                "id": "232",
                "name": 'Ukraine'
            }, {
                "id": "233",
                "name": 'Uganda'
            }, {
                "id": "234",
                "name": 'US Minor Outlying Islands'
            }, {
                "id": "235",
                "name": 'United States'
            }, {
                "id": "236",
                "name": 'Uruguay'
            }, {
                "id": "237",
                "name": 'Uzbekistan'
            }, {
                "id": "238",
                "name": 'Holy See (City Vatican State)'
            }, {
                "id": "239",
                "name": 'Saint Vincent and the Grenadines'
            }, {
                "id": "240",
                "name": 'Venezuela'
            }, {
                "id": "241",
                "name": 'Virgin Islands (British)'
            }, {
                "id": "242",
                "name": 'Virgin Islands (USA)'
            }, {
                "id": "243",
                "name": 'Vietnam'
            }, {
                "id": "244",
                "name": 'Vanuatu'
            }, {
                "id": "245",
                "name": 'Wallis and Futuna Islands'
            }, {
                "id": "246",
                "name": 'Samoa'
            }, {
                "id": "247",
                "name": 'Kosovo'
            }, {
                "id": "248",
                "name": 'Yemen'
            }, {
                "id": "249",
                "name": 'Mayotte'
            }, {
                "id": "250",
                "name": 'South Africa'
            }, {
                "id": "251",
                "name": 'Zambia'
            }, {
                "id": "252",
                "name": 'Zimbabwe'
            }];

            var data = {
                "custentity_pls_emppreferredcountrylist": custentity_pls_emppreferredcountrylist,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('Listofcustentity_pls_emppreferredcountry', 'Listofcustentity_pls_emppreferredcountry' + ex);
        }
    }

    function getCountryList() {
        try {
            var filters = [];
            var columns = [];
            var countryList = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customrecord_tms_country_list',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                countryList.push(rec);
                return true;
            });

            var data = {
                "countryList": countryList,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('getCountryList', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }

    function getLocationList() {
        try {
            var filters = [];
            var columns = [];
            var locationList = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customrecord_tms_location',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                locationList.push(rec);
                return true;
            });

            var data = {
                "locationList": locationList,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('getLocationList', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }

    function Listofcustentity_pls_emp_ecansitf(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var custentity_pls_emp_ecansitfSearch = search.create({
                type: 'customlist_pls_emp_listecansitf',
                filters: filter,
                columns: columns
            }).run();

            var custentity_pls_emp_ecansitflist = [];
            custentity_pls_emp_ecansitfSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                custentity_pls_emp_ecansitflist.push(rec);
                return true;
            });

            var data = {
                "custentity_pls_emp_ecansitflist": custentity_pls_emp_ecansitflist,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('Listofcustentity_pls_emp_ecansitf', 'Listofcustentity_pls_emp_ecansitf' + ex);
        }
    }

    function Listofcustentity_pls_emp_industrainfund(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var custentity_pls_emp_industrainfundSearch = search.create({
                type: 'customlist_pls_emp_listindtrafund',
                filters: filter,
                columns: columns
            }).run();

            var custentity_pls_emp_industrainfundlist = [];
            custentity_pls_emp_industrainfundSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                custentity_pls_emp_industrainfundlist.push(rec);
                return true;
            });

            var data = {
                "custentity_pls_emp_industrainfundlist": custentity_pls_emp_industrainfundlist,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('Listofcustentity_pls_emp_industrainfund', 'Listofcustentity_pls_emp_industrainfund' + ex);
        }
    }

    function Listofcustentity_pls_emppensionfundauth(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var custentity_pls_emppensionfundauthSearch = search.create({
                type: 'customlist_pls_emp_penfundauthlist',
                filters: filter,
                columns: columns
            }).run();

            var custentity_pls_emppensionfundauthlist = [];
            custentity_pls_emppensionfundauthSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                custentity_pls_emppensionfundauthlist.push(rec);
                return true;
            });

            var data = {
                "custentity_pls_emppensionfundauthlist": custentity_pls_emppensionfundauthlist,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('Listofcustentity_pls_emppensionfundauth', 'Listofcustentity_pls_emppensionfundauth' + ex);
        }
    }

    function Listofemployeetype(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var typesearch = search.create({
                type: search.Type.EMPLOYEETYPE,
                filters: filter,
                columns: columns
            }).run();

            var employeetypelist = [];

            typesearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                employeetypelist.push(rec);
                return true;
            });

            var data = {
                "employeetypelist": employeetypelist,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('Listofemployeetype', 'Listofemployeetype' + ex);
        }
    }

    function Listofemployeestatus(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                }),
                search.createFilter({
                    name: 'internalid',
                    operator: search.Operator.NONEOF,
                    values: ['3']
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'internalid'
                }),
                search.createColumn({
                    name: 'name'
                }).sort(false)
            ];

            var employeestatusSearch = search.create({
                type: search.Type.EMPLOYEE_STATUS,
                filters: filter,
                columns: columns
            }).run();

            var Employeestatuslist = [];
            employeestatusSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                Employeestatuslist.push(rec);
                return true;
            });

            var data = {
                "employeestatuslist": Employeestatuslist,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('Listofemployeestatus', 'Listofemployeestatus' + ex);
        }
    }

    function Listofcustentity_pls_employement_type(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var custentity_pls_employement_typeSearch = search.create({
                type: 'customlist_pls_employeementtype',
                filters: filter,
                columns: columns
            }).run();

            var custentity_pls_employement_typeList = [];
            //  log.debug("custentity_pls_employement_typeSearch123",JSON.stringify(custentity_pls_employement_typeSearch))
            custentity_pls_employement_typeSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                custentity_pls_employement_typeList.push(rec);
                return true;
            });

            var data = {
                "empreslist": custentity_pls_employement_typeList,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('Listofcustentity_pls_employement_type', 'Listofcustentity_pls_employement_type' + ex);
        }
    }

    function Listofcustentity_pls_emp_workcalender(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var custentity_pls_emp_workcalenderSearch = search.create({
                type: 'customrecord_pls_leavepaycalender',
                filters: filter,
                columns: columns
            }).run();

            var custentity_pls_emp_workcalenderList = [];
            custentity_pls_emp_workcalenderSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                custentity_pls_emp_workcalenderList.push(rec);
                return true;
            });

            var data = {
                "custentity_pls_emp_workcalenderlist": custentity_pls_emp_workcalenderList,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('Listofcustentity_pls_emp_workcalender', 'Listofcustentity_pls_emp_workcalender' + ex);
        }
    }
    function Listofcustentity_pls_bankid(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var custentity_pls_bankidSearch = search.create({
                type: 'customrecord_pls_bankmaster',
                filters: filter,
                columns: columns
            }).run();

            var custentity_pls_bankidList = [];
            custentity_pls_bankidSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                custentity_pls_bankidList.push(rec);
                return true;
            });

            var data = {
                "custentity_pls_bankidlist": custentity_pls_bankidList,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('Listofcustentity_pls_bankid', 'Listofcustentity_pls_bankid' + ex);
        }
    }

    function Listofeducationlevel(dataIn) {
        try {
            var educationlevellist = [{
                "id": "1",
                "name": "Certificate of Training"
            }, {
                "id": "2",
                "name": "High School Diploma"
            }, {
                "id": "3",
                "name": "Bachelor Degree"
            }, {
                "id": "4",
                "name": "Masters Degree"
            }, {
                "id": "5",
                "name": "Doctorate"
            }, {
                "id": "6",
                "name": "Other"
            }];

            var data = {
                "educationlevellist": educationlevellist,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('Listofeducationlevel', 'Listofeducationlevel' + ex);
        }
    }

    function Listofdependentgender(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var dependentgenderSearch = search.create({
                type: 'customlist_pls_gender_list',
                filters: filter,
                columns: columns
            }).run();

            var dependentgenderlist = [];
            dependentgenderSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                dependentgenderlist.push(rec);
                return true;
            });

            var data = {
                "dependentgenderlist": dependentgenderlist,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('Listofdependentgender', 'Listofdependentgender' + ex);
        }
    }
    function Listofrelation(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var relationSearch = search.create({
                type: 'customlist_pls_dep_relation',
                filters: filter,
                columns: columns
            }).run();

            var relationlist = [];
            relationSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                relationlist.push(rec);
                return true;
            });

            var data = {
                "relationlist": relationlist,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('Listofrelation', 'Listofrelation' + ex);
        }
    }

    function Listofresidentialstatus(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var residentialstatusSearch = search.create({
                type: 'customlist_pls_list_emp_res_status',
                filters: filter,
                columns: columns
            }).run();

            var residentialstatuslist = [];
            residentialstatusSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                residentialstatuslist.push(rec);
                return true;
            });

            var data = {
                "residentialstatuslist": residentialstatuslist,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('Listofresidentialstatus', 'Listofresidentialstatus' + ex);
        }
    }

    function Listofnationality(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var nationalitySearch = search.create({
                type: 'customrecord_pls_emp_nationality',
                filters: filter,
                columns: columns
            }).run();

            var nationalitylist = [];
            nationalitySearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                nationalitylist.push(rec);
                return true;
            });

            var data = {
                "nationalitylist": nationalitylist,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('Listofnationality', 'Listofnationality' + ex);
        }
    }

    function Listofcoursetype(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var coursetypeSearch = search.create({
                type: 'customlist_pls_coursetype',//customlist_pls_coursetype_2
                filters: filter,
                columns: columns
            }).run();

            var coursetypelist = [];
            coursetypeSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                coursetypelist.push(rec);
                return true;
            });

            var data = {
                "coursetypelist": coursetypelist,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('Listofcoursetype', 'Listofcoursetype' + ex);
        }
    }

    function listofempcoursetype(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var docnameSearch = search.create({
                type: 'customlist_pls_coursetype',//customlist_pls_coursetype_2
                filters: filter,
                columns: columns
            }).run();

            var coursetyepempc = [];
            docnameSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                coursetyepempc.push(rec);
                return true;
            });

            var data = {
                "coursetyepempc": coursetyepempc,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('List of course Type', 'List of course Type' + ex);
        }
    }

    function listofmedicalstatus(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var docnameSearch = search.create({
                type: 'customlist_pls_med_hist_sts',
                filters: filter,
                columns: columns
            }).run();

            var medistatus = [];
            docnameSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                medistatus.push(rec);
                return true;
            });

            var data = {
                "medistatus": medistatus,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('ListofDocument', 'ListofDocument' + ex);
        }
    }
    function ListofDocumentvaccinename(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var docnameSearch = search.create({
                type: 'customlist_pls_vaccinename',
                filters: filter,
                columns: columns
            }).run();

            var doclist = [];
            docnameSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                doclist.push(rec);
                return true;
            });

            var data = {
                "document_list": doclist,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('ListofDocumentvaccinename', 'ListofDocumentvaccinename' + ex);
        }
    }

    function ListofDocument(dataIn) {
        try {
            var filter = [],
                filterCount = 0,
                column = [],
                doclist = [],
                columnCount = 0;
            filter[filterCount++] = search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            });
            column[columnCount++] = search.createColumn({
                name: 'name'
            });
            column[columnCount++] = search.createColumn({
                name: 'internalid'
            });
            var docnameSearch = search.create({
                type: 'customlist_pls_document_name',
                filters: filter,
                columns: column
            }).run();

            docnameSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                doclist.push(rec)
            });

            var data = {
                "document_list": doclist,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error("ListofDocument", "ListofDocument" + ex);
        }
    }
    function ListofDocumentvaccinrtype(dataIn) {
        try {
            var filter = [
                search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var docnameSearch = search.create({
                type: 'customlist_pls_vaccinationtype',
                filters: filter,
                columns: columns
            }).run();

            var doclist = [];
            docnameSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                doclist.push(rec);
                return true;
            });

            var data = {
                "document_list": doclist,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('ListofDocumentvaccinrtype', 'ListofDocumentvaccinrtype' + ex);
        }
    }

    function Listofedu(dataIn) {
        try {
            var filter = [],
                filterCount = 0,
                column = [],
                doclist = [],
                columnCount = 0;
            filter[filterCount++] = search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            });
            column[columnCount++] = search.createColumn({
                name: 'name'
            });
            column[columnCount++] = search.createColumn({
                name: 'internalid'
            });
            var docnameSearch = search.create({
                type: 'customlist_pls_edudocname',
                filters: filter,
                columns: column
            }).run();

            docnameSearch.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                doclist.push(rec)
            });
            log.debug("doclist", doclist);
            var data = {
                "edu_list": doclist,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error("Listofedu", "Listofedu" + ex);
        }
    }


    function getkraratinglist(dataIn) {

        var kraRatingList = [];
        var columns = [];
        var filters = [];

        filters.push(search.createFilter({
            name: 'custrecord_pls_mcq_subsi',
            operator: search.Operator.ANYOF,
            values: dataIn.hhdSubsidiaryValue
        }));

        filters.push(search.createFilter({
            name: 'isinactive',
            operator: search.Operator.ANYOF,
            values: 'F'
        }));

        columns.push(search.createColumn({
            name: 'custrecord_pls_srno',
            sort: search.Sort.ASC
        }));

        columns.push(search.createColumn({
            name: 'name'
        }));

        columns.push(search.createColumn({
            name: 'internalid'
        }));

        var result = search.create({
            type: 'customrecord_pls_mcq_option',
            filters: filters,
            columns: columns
        }).run();

        var searchResults = result.getRange({
            start: 0,
            end: 1000
        });

        searchResults.forEach(function (result) {
            var id = result.getValue({
                name: 'internalid'
            });

            var getResultArr = {
                "id": id,
                "name": result.getValue({
                    name: 'name'
                })
            };

            kraRatingList.push(getResultArr);
        });

        var data = {
            "kraratinglist": kraRatingList
        };

        return data;
    }


    function getfirstreviweraverage(rids) {
        try {
            var filter = [
                search.createFilter({
                    name: 'custrecord_pms_kra_appemp',
                    operator: search.Operator.ANYOF,
                    values: rids
                })
            ];

            var columns = [
                search.createColumn({
                    name: 'internalid'
                }),
                search.createColumn({
                    name: 'custrecord_pms_kraweightage'
                }),
                search.createColumn({
                    name: 'custrecord_pms_kra_mgrachive'
                }),
                search.createColumn({
                    name: 'custrecord_pls_kra_manager_rating'
                })
            ];

            var results = search.create({
                type: 'customrecord_pms_empkraassisment',
                filters: filter,
                columns: columns
            }).run().getRange({
                start: 0,
                end: 1000
            });

            var totalAverage = 0;
            var count = 0;

            if (results) {
                results.forEach(function (result) {

                    var kraWeightage = parseFloat(result.getValue('custrecord_pms_kraweightage').replace('%', ''));
                    var managerAchievement = parseFloat(result.getValue('custrecord_pms_kra_mgrachive').replace('%', ''));

                    if (nullcheck(managerAchievement) && nullcheck(kraWeightage)) {
                        var finalValue = parseFloat(parseFloat(managerAchievement) * parseFloat(kraWeightage)) / 100;
                        totalAverage += parseFloat(finalValue);
                        count++;
                    }
                });
            }

            // Return the average only if there are results
            return count > 0 ? totalAverage / count : 0;
        } catch (error) {
            log.error('Error calculating first reviewer average:', error);
            throw error;
        }
    }



    function getSelfRatingAverage(Rid) {
        log.debug("getSelfRatingAverage-RID", Rid)
        try {
            var filter = [];
            var columns = [];
            var selfAverage = 0;

            if (nullcheck(Rid)) {
                filter.push({
                    name: 'custrecord_pms_kra_appemp',
                    operator: 'anyof',
                    values: [Rid]
                });

                columns.push({
                    name: 'internalid',
                    sort: search.Sort.ASC,
                });
                columns.push({
                    name: 'custrecord_pms_empass_keyresarea'
                });
                columns.push({
                    name: 'custrecord_pms_empkraname'
                });
                columns.push({
                    name: 'custrecord_pms_kraweightage'
                });
                columns.push({
                    name: 'custrecord_pms_kra_selfachive'
                });
                columns.push({
                    name: 'custrecord_pls_kra_self_rating'
                });

                var results = search.create({
                    type: 'customrecord_pms_empkraassisment',
                    filters: filter,
                    columns: columns
                }).run().getRange({
                    start: 0,
                    end: 100
                });
                log.debug("results-rating avg", JSON.stringify(results))
                if (nullcheck(results)) {
                    results.forEach(function (result) {
                        var kraWeightage = parseFloat(result.getValue('custrecord_pms_kraweightage').replace('%', ''));
                        var selfAchievement = parseFloat(result.getValue('custrecord_pms_kra_selfachive').replace('%', ''));

                        if (nullcheck(selfAchievement)) {
                            var finalValue = (selfAchievement * kraWeightage) / 100;
                            log.debug('finalValue-self-save', finalValue);
                            selfAverage += finalValue;
                        }
                    });
                } else {
                    log.debug('results notavailable', 'results notavailable');
                }

            }

            return selfAverage;
        } catch (ex) {
            log.error("INgetselfratingaverage", "INgetselfratingaverage" + ex);
        }
    }


    function getKpiRating(totalAverage, subid) {
        log.debug("getKpiRating-totalAverage", totalAverage)
        log.debug("getKpiRating-subid", subid)
        try {
            var kpiRatingId = '';
            var filters = [];
            var columns = [];

            filters.push({
                name: 'custrecord_pls_mcq_subsi',
                operator: 'anyof',
                values: [subid]
            });
            filters.push({
                name: 'isinactive',
                operator: 'anyof',
                values: ['F']
            });

            columns.push({
                name: 'internalid'
            });
            columns.push({
                name: 'name'
            });
            columns.push({
                name: 'custrecord_pls_score',
                sort: search.Sort.ASC,
            });

            var result = search.create({
                type: 'customrecord_pls_mcq_option',
                filters: filters,
                columns: columns
            }).run().getRange({
                start: 0,
                end: 100
            });

            log.debug('result', result);

            for (var i = 0; i < result.length; i++) {
                var percentage = parseFloat(result[i].getValue('custrecord_pls_score').replace('%', ''));



                if ((i + 1) < result.length) {
                    var percentage1 = parseFloat(result[i + 1].getValue('custrecord_pls_score'));
                    log.debug('percentage1', percentage1);
                }

                log.debug('totalAverage', 'totalAverage ' + totalAverage + ' percentage ' + percentage + ' percentage1 ' + percentage1);

                if (totalAverage >= percentage && totalAverage >= percentage1) { // 85 <= 80 &&
                    log.debug('in if condition', result[i + 1].getValue('internalid'));
                    kpiRatingId = result[i + 1].getValue('internalid');
                    break;
                }
                if (totalAverage <= percentage && totalAverage <= percentage1) { // 85 <= 80 &&
                    log.debug('in if condition', result[i + 1].getValue('internalid'));
                    kpiRatingId = result[i + 1].getValue('internalid');
                    break;
                }
            }

            log.debug('kpiRatingId', kpiRatingId);

            return kpiRatingId;
        } catch (ex) {
            log.error("getkpirating", "getkpirating" + ex);
        }
    }

    function getEntitlementRecordId(dataIn) {
        try {
            var calenderId = search.lookupFields({
                type: 'employee',
                id: dataIn.userId,
                columns: ['custentity_pls_emp_workcalender']
            }).custentity_pls_emp_workcalender[0].value;

            log.debug("calenderId", calenderId)
            var filters = [];
            filters.push(search.createFilter({
                name: 'custrecord_pls_leaveenroll_empname',
                operator: 'anyof',
                values: [dataIn.userId]
            }));
            if (calenderId) {
                filters.push(search.createFilter({
                    name: 'custrecordpls_leaveenroll_empcalender',
                    operator: 'is',
                    values: [calenderId]
                }));
            }

            var columns = [];
            columns.push(search.createColumn({
                name: 'internalid'
            }));

            var results = search.create({
                type: 'customrecord_pls_emp_leave_enrollment',
                filters: filters,
                columns: columns
            }).run();
            log.debug("results-enrollment", results)

            var enrollmentId = '';
            if (nullcheck(results)) {
                enrollmentId = results[0].getValue('internalid');
            }
            log.debug("results-enrollmentId", enrollmentId)
            var filters1 = [];
            filters1.push(search.createFilter({
                name: 'custrecord_pls_ele_type',
                operator: 'anyof',
                values: ['16']
            }));
            if (enrollmentId) {
                filters1.push(search.createFilter({
                    name: 'custrecord_pls_ref_empenrollment',
                    operator: 'anyof',
                    values: [enrollmentId]
                }));
            }

            var columns1 = [];
            columns1.push(search.createColumn({
                name: 'internalid'
            }));
            columns1.push(search.createColumn({
                name: 'custrecord_pls_ele_type'
            }));
            columns1.push(search.createColumn({
                name: 'custrecord_pls_ele_ballevae'
            }));

            var results1 = search.create({
                type: 'customrecord_pls_empleventitle',
                filters: filters1,
                columns: columns1
            }).run();

            var intitlementId = '';
            if (nullcheck(results1)) {
                intitlementId = results1[0].getValue('internalid');
            }
            log.debug("intitlementId-results", intitlementId)
            return intitlementId;
        } catch (ex) {
            log.error('In GetEntitlementRecordId Exception', ex);
            var data = {
                failed: [{
                    message: ex.message
                }]
            };
            return data;
        }
    }

    function getBandName(totalAverage) {
        try {
            log.debug('getBandName-totalAverage', totalAverage);
            var bandName = '';
            var filters = [];
            var columns = [];

            filters.push({
                name: 'isinactive',
                operator: 'anyof',
                values: ['F']
            });

            columns.push({
                name: 'internalid'
            });
            columns.push({
                name: 'name'
            });
            columns.push({
                name: 'custrecord_pls_pms_band_lowerrange'
            });
            columns.push({
                name: 'custrecord_pls_pms_band_upperrange'
            });

            var result = search.create({
                type: 'customrecord_pls_pms_bandmaster',
                filters: filters,
                columns: columns
            }).run().getRange({
                start: 0,
                end: 100
            });



            for (var i = 0; i < result.length; i++) {
                var lowerRange = parseFloat(result[i].getValue('custrecord_pls_pms_band_lowerrange'));
                var upperRange = parseFloat(result[i].getValue('custrecord_pls_pms_band_upperrange'));
                if (parseFloat(totalAverage) >= parseFloat(lowerRange) && parseFloat(totalAverage) <= parseFloat(upperRange)) {
                    bandName = result[i].getValue('name');
                    break; // exit the loop once the band name is found
                }


            }

            return bandName;
        } catch (ex) {
            log.error("getbandname", "getbandname" + ex);
        }
    }


    function get3rdachivementaverage(rids) {
        try {
            if (!nullcheck(rids)) {
                return 0;
            }

            var filter = search.createFilter({
                name: 'custrecord_pms_kra_appemp',
                operator: search.Operator.ANYOF,
                values: rids
            });

            var columns = [
                search.createColumn({
                    name: 'internalid'
                }),
                search.createColumn({ name: 'custrecord_pms_kraweightage' }),
                search.createColumn({ name: 'custrecord_pls_3d_achievement' }),
                search.createColumn({ name: 'custrecord_pls_3d_kra_kpi_rating' })
            ];

            var results = search.create({
                type: 'customrecord_pms_empkraassisment',
                filters: [filter],
                columns: columns
            }).run();

            if (!nullcheck(results)) {
                return 0;
            }

            var totalAverage = 0;

            results.each(function (result) {

                var kraWeightage = parseFloat(result.getValue('custrecord_pms_kraweightage').replace('%', '')); //
                var thirdReviewAchievement = parseFloat(result.getValue('custrecord_pls_3d_achievement').replace('%', ''));

                if (nullcheck(thirdReviewAchievement) && nullcheck(kraWeightage)) {
                    var finalValue = parseFloat(parseFloat(thirdReviewAchievement) * parseFloat(kraWeightage)) / 100;
                    totalAverage += parseFloat(finalValue);
                }
                return true;
            });

            return totalAverage;

        } catch (ex) {
            log.error('get3rdAchievementAverage', 'Error calculating 3rd achievement average: ' + ex);
            return 0;
        }
    }



    function getempstatuslist() {
        try {
            var Employeestatuslist = [];
            var idarray = [];
            var employeestatusSearch = search.create({
                type: 'employeestatus',
                filters: [
                    ['isinactive', 'is', 'F'],
                    'AND',
                    ['internalid', 'noneof', '1', '2', '3']
                ],
                columns: [
                    search.createColumn({
                        name: 'internalid'
                    }),
                    search.createColumn({
                        name: 'name'
                    })
                ]
            }).run();

            if (employeestatusSearch != "" && employeestatusSearch != null) {
                employeestatusSearch.each(function (result) {
                    var id = result.getValue("internalid");

                    var getResultArr = {
                        "id": result.getValue("internalid"),
                        "name": result.getValue("name")
                    }

                    Employeestatuslist.push(getResultArr);
                });
                var data = {
                    "empstatuslist": Employeestatuslist
                };
                return data;
            }
        } catch (ex) {
            log.error("getempstatuslist", ex);
            return {
                "error": ex.message
            };
        }
    }

    function ListofQuestion() {
        try {
            var QuestionList = [{
                "id": "1",
                "name": "I would ask for this individual"
            }, {
                "id": "2",
                "name": "I would accept this individual"
            }, {
                "id": "3",
                "name": "I would prefer not to have this  individual"
            }];

            var data = {
                "QuestionList": QuestionList,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error("ListofQuestion", ex);
            return {
                "error": ex.message
            };
        }
    }
    function getsecondndRatingAverage(rids) {
        var filter = [
            search.createFilter({
                name: 'custrecord_pms_kra_appemp',
                operator: search.Operator.ANYOF,
                values: rids
            })
        ];

        var columns = [
            search.createColumn({
                name: 'internalid'
            }),
            search.createColumn({
                name: 'custrecord_pms_kraweightage'
            }),
            search.createColumn({
                name: 'custrecord_pms_kra_revachive'
            }),
            search.createColumn({
                name: 'custrecord_pls_kra_reviewer_rating'
            })
        ];

        var results = search.create({
            type: 'customrecord_pms_empkraassisment',
            filters: filter,
            columns: columns
        }).run();

        var totalAverage = 0;

        results.each(function (result) {
            var notApplicable = result.getValue('custrecord_pls_kra_reviewer_rating');
            // if (notApplicable != '6') {
            var kraWeightage = parseFloat(result.getValue('custrecord_pms_kraweightage').replace('%', '')); //
            var reviewerAchievement = parseFloat(result.getValue('custrecord_pms_kra_revachive').replace('%', ''));

            if (nullcheck(reviewerAchievement) && nullcheck(kraWeightage)) {
                var finalValue = parseFloat(parseFloat(reviewerAchievement) * parseFloat(kraWeightage)) / 100;
                totalAverage += parseFloat(finalValue);
            }
            return true;
        });

        return totalAverage;

    }
    // Cr 03-03-2025 new added 
    function GetEntitlemntrecordid(UserID) {
        try {
            var calenderId = search.lookupFields({
                type: search.Type.EMPLOYEE,
                id: UserID,
                columns: ['custentity_pls_emp_workcalender']
            }).custentity_pls_emp_workcalender[0].value;

            var filters = [
                ['custrecord_pls_leaveenroll_empname', 'anyof', UserID]
            ];
            log.debug("calenderId", calenderId);
            log.debug("UserID", UserID);
            if (calenderId) {
                filters.push('AND', ['custrecordpls_leaveenroll_empcalender', 'is', calenderId]);
            }

            var results = search.create({
                type: 'customrecord_pls_emp_leave_enrollment',
                filters: filters,
                columns: ['internalid']
            }).run().getRange({ start: 0, end: 1 });

            var enrollmentId = results.length > 0 ? results[0].getValue('internalid') : '';
            log.debug("enrollmentId", enrollmentId);
            var filter1 = [
                ['custrecord_pls_ele_type', 'anyof', '16'] // Leave Entitlement Record 12 - Leave Type = Comp Off (66 Compensatory Holiday)
            ];

            if (enrollmentId) {
                filter1.push('AND', ['custrecord_pls_ref_empenrollment', 'anyof', enrollmentId]);
            }

            var results1 = search.create({
                type: 'customrecord_pls_empleventitle',
                filters: filter1,
                columns: ['internalid']
            }).run().getRange({ start: 0, end: 1 });

            var entitlementId = results1.length > 0 ? results1[0].getValue('internalid') : '';
            log.debug("entitlementId", entitlementId);
            return entitlementId;
        } catch (ex) {
            log.debug("In GetEntitlemntrecordid Exception", "Error: " + ex.message);
            return { failed: [{ message: ex.message }] };
        }
    }
    // Cr 03-03-2025 end

    function ListEmployeeSubsidary(dataIn) {
        try {
            var columns = [
                search.createColumn({
                    name: 'internalid'
                }),
                search.createColumn({
                    name: 'firstname',
                    sort: search.Sort.ASC
                }),
                search.createColumn({
                    name: 'entityid'
                }),
                search.createColumn({
                    name: 'lastname'
                })
            ];

            var filters = [
                search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.IS,
                    values: [dataIn.hhdSubsidiaryValue]
                })

            ];

            var searchObj = search.create({
                type: search.Type.EMPLOYEE,
                columns: columns,
                filters: filters
            });

            var searchResult = searchObj.run();
            var recs = [];

            searchResult.each(function (result) {
                var rec = {
                    "cnt": recs.length + 1,
                    "id": result.getValue('internalid'),
                    "name": result.getValue('entityid')
                };
                recs.push(rec);
                return true;
            });

            var data = {
                "employeeList": recs,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('ListEmployeeSubsidary', ex);
        }
    }

    function getProjectList(dataIn, paramid) {
        try {
            var filters = [];
            var columns = [];
            var projectList = [];

            var get_def_non_proj_exp_ess = search.lookupFields({
                type: 'subsidiary',
                id: dataIn.hhdSubsidiaryValue,
                columns: [
                    'custrecord_default_nonexpense_project'
                ]
            });

            var get_nonexpense_project_id = get_def_non_proj_exp_ess.custrecord_default_nonexpense_project && get_def_non_proj_exp_ess.custrecord_default_nonexpense_project.length
                ? get_def_non_proj_exp_ess.custrecord_default_nonexpense_project[0].value
                : '';
            log.debug('Default Non Project Expense (ESS)', get_nonexpense_project_id);

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            filters.push(search.createFilter({
                name: 'subsidiary',
                operator: search.Operator.ANYOF,
                values: [dataIn.hhdSubsidiaryValue]
            }));

            filters.push(search.createFilter({
                name: 'allowallresourcesfortasks',
                operator: search.Operator.IS,
                values: ['T']
            }));

            filters.push(search.createFilter({
                name: 'status',
                operator: search.Operator.NONEOF,
                values: [1]
            }));

            filters.push(search.createFilter({
                name: 'allowexpenses',
                operator: search.Operator.IS,
                values: ['T']
            }));

            if (nullcheck(paramid) && parseInt(paramid) === 2 && get_nonexpense_project_id) {
                filters.push(search.createFilter({
                    name: 'internalid',
                    operator: search.Operator.ANYOF,
                    values: get_nonexpense_project_id
                }));
            }
            else if (nullcheck(paramid) && parseInt(paramid) === 1 && get_nonexpense_project_id) {
                filters.push(search.createFilter({
                    name: 'internalid',
                    operator: search.Operator.NONEOF,
                    values: get_nonexpense_project_id
                }));
            }

            columns = [
                search.createColumn({ name: 'internalid' }),
                search.createColumn({ name: 'entityid' }),
                search.createColumn({ name: 'companyname' }),
                search.createColumn({ name: 'custentity_proj_vessel_name' }),
                search.createColumn({ name: 'custentity_ref_proj_department' }), // Project / Job Name
            ];

            var result_list = search.create({
                type: 'job',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {

                var entityId = result.getValue('entityid') || '';
                var companyName = result.getValue('companyname') || '';
                var proj_vessel_name = result.getValue('custentity_proj_vessel_name') || '';

                var rec = {
                    id: result.getValue('internalid'),
                    name: entityId + ' ' + companyName,
                    cust_vessel_name: proj_vessel_name ? result.getText('custentity_proj_vessel_name') : '',
                    cust_department: result.getValue('custentity_ref_proj_department')
                };

                projectList.push(rec);
                return true;
            });

            return {
                projectList: projectList,
                error: null
            };

        } catch (ex) {
            log.error('getProjectList', 'Error occurred: ' + ex.message);
            return {
                error: ex.message
            };
        }
    }


    function tymtypelisting(dataIn) {
        try {
            var filters = [];
            var columns = [];
            var tymtypelst = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            filters.push(search.createFilter({
                name: 'custrecord_pls_display_in_ess',
                operator: search.Operator.IS,
                values: ['T']
            }));

            columns = [
                search.createColumn({
                    name: 'internalid'
                }),
                search.createColumn({
                    name: 'name'
                })

            ];

            var result_list = search.create({
                type: 'customrecord_entery_time_type',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')// result.getValue('entityid')
                }
                tymtypelst.push(rec);
                return true;
            });
            log.debug("tymtypelst", JSON.stringify(tymtypelst))
            var data = {
                "tymtypelsts": tymtypelst,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('tymtypelsts', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }
    function ListDepartmentOKR(dataIn) {
        try {
            var columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];
            log.debug("[dataIn.hhdCountryValue]", dataIn.hhdCountryValue)
            var filters = [];
            if (dataIn.CompObjID != "") {
                filters.push(search.createFilter({
                    name: 'internalid',
                    join: 'CUSTRECORD_PLS_NGRCOMPOBJMASTER',
                    operator: search.Operator.IS,
                    values: [dataIn.CompObjID]
                }));
                filters.push(search.createFilter({
                    name: 'custrecord_pls_subsi_nigeria',
                    join: 'CUSTRECORD_PLS_NGRCOMPOBJMASTER',
                    operator: search.Operator.IS,
                    values: [dataIn.hhdSubsidiaryValue]
                }));
                filters.push(search.createFilter({
                    name: 'custrecord_pls_country_nigeria',
                    join: 'CUSTRECORD_PLS_NGRCOMPOBJMASTER',
                    operator: search.Operator.IS,
                    values: [dataIn.hhdCountryValue]
                }));
            } else {
                filters.push(search.createFilter({
                    name: 'custrecord_pls_subsi_nigeria',
                    join: 'CUSTRECORD_PLS_NGRCOMPOBJMASTER',
                    operator: search.Operator.IS,
                    values: [dataIn.hhdSubsidiaryValue]
                }));
                filters.push(search.createFilter({
                    name: 'custrecord_pls_country_nigeria',
                    join: 'CUSTRECORD_PLS_NGRCOMPOBJMASTER',
                    operator: search.Operator.IS,
                    values: [dataIn.hhdCountryValue]
                }));
            }

            var searchObj = search.create({
                type: 'customrecord_pls_nigeriacompanyobj',
                columns: columns,
                filters: filters
            });

            var searchResult = searchObj.run();
            var loadResultList = [];
            log.debug("searchResultokr", JSON.stringify(searchResult))
            searchResult.each(function (result) {
                var recj = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                loadResultList.push(recj)
                return true;
            });

            var data = {
                "LoadDepartmentOKRList": loadResultList,
                "DepartmentObjectivevalue": null,
                "error": null
            };

            return data;

        } catch (ex) {
            log.error('ListDepartmentOKR', ex);
        }
    }

    function ListCompanyObjectiveOKR(dataIn) {
        try {

            var columnCompanyObjective = [],
                loadCompanyObjectiveList = [],
                columnCount = 0,
                filterCompanyObjective = [];

            columnCompanyObjective.push(search.createColumn({
                name: 'internalid'
            }));
            columnCompanyObjective.push(search.createColumn({
                name: 'custrecord_pls_pmscompobj'
            }));
            columnCompanyObjective.push(search.createColumn({
                name: 'custrecord_pls_date_nigeria'
            }));
            columnCompanyObjective.push(search.createColumn({
                name: 'custrecord_pls_enddate_nigeria'
            }));

            filterCompanyObjective.push(search.createFilter({
                name: 'custrecord_pls_subsi_nigeria',
                operator: search.Operator.ANYOF,
                values: dataIn.hhdSubsidiaryValue
            }));

            var customrecord_pls_comp_objectiveSearch = search.create({
                type: 'customrecord_pls_comp_objective',
                filters: filterCompanyObjective,
                columns: columnCompanyObjective
            }).run();

            var loadCompanyObjectiveList = customrecord_pls_comp_objectiveSearch.map(function (result) {
                return {
                    "id": result.getValue('internalid'),
                    "name": result.getText('custrecord_pls_pmscompobj')
                }
            });

            var data = {
                "CompanyObjectiveList": loadCompanyObjectiveList,
                "error": null
            };

            return data;

        } catch (ex) {
            log.error('List Company Objective', ex);
        }
    }

    function Gettrainerlist(dataIn) {
        try {

            var filters = [];
            var columns = [];
            var employeeList = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));
            filters.push(search.createFilter({
                name: 'employeestatus',
                operator: search.Operator.NONEOF,
                values: ['3']
            }));

            filters.push(search.createFilter({
                name: 'subsidiary',
                operator: search.Operator.IS,
                values: [dataIn.hhdSubsidiaryValue]
            }));

            columns = [
                search.createColumn({
                    name: 'internalid'
                }),

                search.createColumn({
                    name: 'firstname'
                }),

            ];

            var result_list = search.create({
                type: search.Type.EMPLOYEE,
                filters: filters,
                columns: columns
            }).run();
            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('firstname')
                }
                employeeList.push(rec);
                return true;
            });
            log.debug("employeeList-train-line", JSON.stringify(employeeList))
            var data = {
                "employeeList": employeeList,
                "error": null
            };


            return data;
        } catch (ex) {
            log.error('Gettrainerlist', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }
    function GetEmployeeDesignations() {
        try {
            var filters = [];
            var columns = [];
            var designationList = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customlist_pls_designationlist',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                designationList.push(rec);
                return true;
            });

            var data = {
                "designationList": designationList,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('GetEmployeeDesignations', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }
    function Gettrainingtypelist() {
        try {
            var filters = [];
            var columns = [];
            var trainingTypeList = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            columns = [
                search.createColumn({
                    name: 'name',
                    sort: search.Sort.ASC
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customlist_nvt_trainingtype',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                trainingTypeList.push(rec);
                return true;
            });

            var data = {
                "trainingTypeList": trainingTypeList,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('Gettrainingtypelist', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }

    function GetEmployeetrainwishlist() {
        try {
            var filters = [];
            var columns = [];
            var trainwishish = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            columns = [
                search.createColumn({
                    name: 'name',
                    sort: search.Sort.ASC
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customlist_pls_training_wishlist',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                trainwishish.push(rec);
                return true;
            });

            var data = {
                "trainwishish": trainwishish,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('GetEmployeetrainwishlist', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }

    function Getsubjectlist() {
        try {
            var filters = [];
            var columns = [];
            var trainingSubjectList = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            columns = [
                search.createColumn({
                    name: 'name',
                    sort: search.Sort.ASC
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customlist_pms_trainingtype',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                trainingSubjectList.push(rec);
                return true;
            });

            var data = {
                "trainingSubjectList": trainingSubjectList,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('Getsubjectlist', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }

    function getSubsidiary() {
        try {
            var filters = [];
            var columns = [];
            var subsidiaryList = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            columns = [
                search.createColumn({
                    name: 'name',
                    sort: search.Sort.ASC
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'subsidiary',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                subsidiaryList.push(rec);
                return true;
            });

            var data = {
                "subsidiaryList": subsidiaryList,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('getSubsidiaryList', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }

    function Gettopiclist_ven_new(dataIn) {
        try {
            log.debug('Gettopiclist_ven_new', dataIn.Subjectlistid);
            var subjectids = dataIn.Subjectlistid;
            var dept = dataIn.Department;
            var filters = [];
            var columns = [];
            var trainingTopicList = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            if (subjectids) {
                filters.push(search.createFilter({
                    name: 'custrecord_pls_subject_topic',
                    operator: search.Operator.IS,
                    values: subjectids
                }));

            }

            columns = [
                search.createColumn({
                    name: 'name',
                    sort: search.Sort.ASC
                }),
                search.createColumn({
                    name: 'internalid'
                }),
                search.createColumn({
                    name: 'custrecord_pls_training_frdate'
                }),
                search.createColumn({
                    name: 'custrecord_pls_training_todate'
                }),
                search.createColumn({
                    name: 'custrecord_pls_emp_reg_starting_date'
                }),
                search.createColumn({
                    name: 'custrecord_pls_emp_reg_end_date'
                }),

            ];

            var result_list = search.create({
                type: 'customrecord_pls_emp_training_topic',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                trainingTopicList.push(rec);
                return true;
            });

            var data = {
                "trainingTopicList": trainingTopicList,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('Gettopiclist_ven_new', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }

    function defaultLoaddepartmenwiseemployee(dataIn) {
        try {
            var recs = [];

            var filters = [
                ["department", "anyof", dataIn.hhdDepartmentValue],
                ["subsidiary", "anyof", dataIn.hhdSubsidiaryValue],
                ["location", "anyof", dataIn.hhdlocation],
                ["isinactive", "is", "F"],
                ["releasedate", "isempty", ""],
                ["custentity_cust_termidate", "isempty", ""]
            ];

            var columns = [
                search.createColumn({
                    name: 'internalid'
                }),
                search.createColumn({
                    name: 'entityid'
                }),
                search.createColumn({
                    name: 'firstname'
                }),
                search.createColumn({
                    name: 'lastname'
                }),
                search.createColumn({
                    name: 'department'
                }),
            ];

            var employeeSearch = search.create({
                type: 'employee',
                filters: filters,
                columns: columns
            }).run();

            employeeSearch.each(function (result) {
                var name = result.getValue('entityid') + ' ' + result.getValue('firstname') + ' ' + result.getValue('lastname')
                var rec = {
                    "empId": result.getValue('internalid'),
                    "empName": name,
                    "deptID": result.getValue('department'),
                    "departmentName": result.getText('department'),
                }
                recs.push(rec)
                return true;
            });

            var data = {
                "loadEmployeeList": recs,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('defaultLoaddepartmenwiseemployee', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }

    function Gettrainingforlist() {
        try {
            var filters = [];
            var columns = [];
            var trainingForList = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            columns = [
                search.createColumn({
                    name: 'name',
                    sort: search.Sort.ASC
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customlist_pls_trainingfor',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var id = result.getValue('internalid');
                if (id != '3') {
                    var rec = {
                        "id": result.getValue('internalid'),
                        "name": result.getValue('name')
                    }
                    trainingForList.push(rec);
                }
                return true;
            });

            var data = {
                "trainingForList": trainingForList,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('Gettrainingforlist', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }

    function Getfromdatelist_ven_new_load(dataIn) {
        try {
            var filters = [];
            var columns = [];
            var TopicdateList = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            columns = [
                search.createColumn({
                    name: 'name',
                    sort: search.Sort.DESC
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customlist_pls_emp_trainingfrom_date',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                TopicdateList.push(rec);
                return true;
            });

            var data = {
                "TopicdateList": TopicdateList,
                "error": null
            };

            log.debug('Gettodatelist_ven_new', JSON.stringify(data));
            return data;
        } catch (ex) {
            log.error('Getfromdatelist_ven_new_load', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }

    function Gettodatelist_ven_new_load(dataIn) {
        try {
            var filters = [];
            var columns = [];
            var TopicdateList2 = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            columns = [
                search.createColumn({
                    name: 'name',
                    sort: search.Sort.DESC
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customlist_pls_emp_trainingto_dates',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                TopicdateList2.push(rec);
                return true;
            });

            var data = {
                "TopicdateList2": TopicdateList2,
                "error": null
            };

            log.debug('Gettodatelist_ven_new', JSON.stringify(data));
            return data;
        } catch (ex) {
            log.error('Gettodatelist_ven_new_load', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }

    function Getsubjectlist_ven_new(dataIn) {
        try {
            log.debug('Getsubjectlist_ven_new', dataIn.trainforlistid);
            var trainTypr = dataIn.trainforlistid;
            var filters = [];
            var columns = [];
            var trainingSubjectList = [];

            if (trainTypr) {
                filters.push(search.createFilter({
                    name: 'custrecord_pls_emp_modeof_training',
                    operator: search.Operator.IS,
                    values: trainTypr
                }));
                filters.push(search.createFilter({
                    name: 'isinactive',
                    operator: search.Operator.IS,
                    values: ['F']
                }));
                filters.push(search.createFilter({
                    name: 'custrecord_pls_emp_traning_approval_stat',
                    operator: search.Operator.ANYOF,
                    values: ['2', '4']
                }));
            }

            columns = [
                search.createColumn({
                    name: 'name',
                    sort: search.Sort.ASC
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customrecord_pls_training_subject',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                trainingSubjectList.push(rec);
                return true;
            });

            var data = {
                "trainingSubjectList": trainingSubjectList,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('Getsubjectlist_ven_new', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }
    function GetTopiclist() {
        try {
            var filters = [];
            var columns = [];
            var topicList = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            columns = [
                search.createColumn({
                    name: 'name',
                    sort: search.Sort.ASC
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customlist_pms_trainingneeds',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                topicList.push(rec);
                return true;
            });

            var data = {
                "topicList": topicList,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('GetTopiclist', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }

    function GetTrainingModelist() {
        try {
            var filters = [];
            var columns = [];
            var trainingModeList = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            columns = [
                search.createColumn({
                    name: 'name',
                    sort: search.Sort.ASC
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customlist_pms_modeof_training',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                trainingModeList.push(rec);
                return true;
            });

            var data = {
                "trainingModeList": trainingModeList,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('GetTrainingModelist', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }

    function GetFrequencylist() {
        try {
            var filters = [];
            var columns = [];
            var frequencyList = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            columns = [
                search.createColumn({
                    name: 'name',
                    sort: search.Sort.ASC
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customlist_training_freq_of_training',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                frequencyList.push(rec);
                return true;
            });

            var data = {
                "frequencyList": frequencyList,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('GetFrequencylist', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }

    function Getinternaltypecontentlist() {
        try {
            var filters = [];
            var columns = [];
            var internalcontentlist = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            columns = [
                search.createColumn({
                    name: 'name',
                    sort: search.Sort.ASC
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customlist_training_internal_contents',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                internalcontentlist.push(rec);
                return true;
            });

            var data = {
                "internalcontentlist": internalcontentlist,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('Getinternaltypecontentlist', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }
    function Gettrainingaidslist() {
        try {
            var filters = [];
            var columns = [];
            var tariningaidslist = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            columns = [
                search.createColumn({
                    name: 'name',
                    sort: search.Sort.ASC
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customlist_training_training_aids',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                tariningaidslist.push(rec);
                return true;
            });

            var data = {
                "tariningaidslist": tariningaidslist,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('Gettrainingaidslist', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }

    function Getexternaltypecontent() {
        try {
            var filters = [];
            var columns = [];
            var externaltypecontentlist = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            columns = [
                search.createColumn({
                    name: 'name',
                    sort: search.Sort.ASC
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customlist_training_external_contents',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                externaltypecontentlist.push(rec);
                return true;
            });

            var data = {
                "externaltypecontentlist": externaltypecontentlist,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('Getexternaltypecontent', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }

    function GetEvaluationMethods() {
        try {
            var filters = [];
            var columns = [];
            var evaluationMethodsList = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            columns = [
                search.createColumn({
                    name: 'name',
                    sort: search.Sort.ASC
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customlist_pls_method_ofevaluation',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                evaluationMethodsList.push(rec);
                return true;
            });

            var data = {
                "EvMthods": evaluationMethodsList,
                "error": null
            };

            log.debug("EvMthods", JSON.stringify(data));
            return data;
        } catch (ex) {
            log.error('GetEvaluationMethods', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }
    function LoanTypeList(dataIn) {
        try {
            var filters = [];
            var columns = [];
            var loanTypeList = [];

            filters.push(search.createFilter({
                name: 'custrecord_pls_show_ess',
                operator: search.Operator.IS,
                values: ['T']
            }));

            columns = [
                search.createColumn({
                    name: 'name',
                    sort: search.Sort.ASC
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customrecord_pls_emp_loancatg',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                loanTypeList.push(rec);
                return true;
            });

            var data = {
                "LoanTypeList": loanTypeList,
                "error": null
            };

            log.debug("LoanTypeList", JSON.stringify(data));
            return data;
        } catch (ex) {
            log.error('LoanTypeList', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }
    function ApplicationStatusList(dataIn) {
        try {
            var filters = [];
            var columns = [];
            var applicationStatusList = [];

            columns = [
                search.createColumn({
                    name: 'name',
                    sort: search.Sort.ASC
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customlist_pls_ela_loanapplicationstat',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                applicationStatusList.push(rec);
                return true;
            });

            var data = {
                "ApplicationStatusList": applicationStatusList,
                "error": null
            };

            log.debug("ApplicationStatusList", JSON.stringify(data));
            return data;
        } catch (ex) {
            log.error('ApplicationStatusList', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }
    function GetNetsalary(emps) {
        try {
            var filters = [];
            var columns = [];
            var netSalary = 0;
            var monthlyGross = 0;

            log.debug("dataIn.userId-Getnetsal", emps)
            filters.push(search.createFilter({
                name: 'custrecord_pls_ctc_employee',
                operator: search.Operator.IS,
                values: emps
            }));

            columns = [
                search.createColumn({
                    name: 'custrecord_pls_netsalary_ctc'
                }),
                search.createColumn({
                    name: 'custrecord_pls_ctc_monthly_gross'
                })
            ];

            var result_list = search.create({
                type: 'customrecord_pls_ctc',
                filters: filters,
                columns: columns
            }).run();
            if (nullcheck(result_list)) {
                result_list.each(function (result) {
                    netSalary = result.getValue('custrecord_pls_netsalary_ctc');
                    monthlyGross = result.getValue('custrecord_pls_ctc_monthly_gross');
                    return true;
                });


            } else {
                netSalary = 10000;
                monthlyGross = 5000;
            }
            var monthlyGrossThreeTimes = parseFloat(monthlyGross * 3).toFixed(2);
            var data = {
                "netSalary": netSalary,
                "monthlyGrossThreeTimes": monthlyGrossThreeTimes,
                "error": null
            };

            log.debug("GetNetsalary", JSON.stringify(data));
            return data;
        } catch (ex) {
            log.error('GetNetsalary', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }

    function getcountofadvnsalary(userId, calenderId) {
        try {
            var count = 0;

            var filters = [
                ["custrecord_pls_emprefrence.internalid", "anyof", userId],
                "AND",
                ["custrecord_pls_ela_loancategory", "anyof", "6"]
            ];

            var columns = [
                search.createColumn({
                    name: "internalid",
                    summary: search.Summary.COUNT
                })
            ];

            var customrecord_pls_emploanapplicationSearch = search.create({
                type: 'customrecord_pls_emploanapplication',
                filters: filters,
                columns: columns
            });

            var searchResult = customrecord_pls_emploanapplicationSearch.run();
            var searchResultRange = searchResult.getRange({
                start: 0,
                end: 1
            });

            if (searchResultRange.length > 0) {
                count = searchResultRange[0].getValue({
                    name: "internalid",
                    summary: search.Summary.COUNT
                });
            }

            return count;
        } catch (ex) {
            log.error({
                title: "getcountofadvnsalary",
                details: ex
            });
        }
    }

    function getcountofeduloan(userId, calenderId) {
        try {
            var count = 0;

            var searchObj = search.create({
                type: 'customrecord_pls_emploanapplication',
                filters: [
                    ["custrecord_pls_emprefrence.internalid", "anyof", userId],
                    "AND",
                    ["custrecord_pls_ela_loancategory", "anyof", "5"]
                ],
                columns: [
                    search.createColumn({
                        name: 'internalid',
                        summary: search.Summary.COUNT
                    })
                ]
            });

            var searchResult = searchObj.run();
            var searchResultRange = searchResult.getRange({
                start: 0,
                end: 1
            });

            if (searchResultRange.length > 0) {
                count = searchResultRange[0].getValue({
                    name: 'internalid',
                    summary: search.Summary.COUNT
                });
            }

            return count;
        } catch (ex) {
            log.error('getcountofeduloan', 'getcountofeduloan ' + ex);
        }
    }

    function year_of_service(hiredate) {
        try {
            var yearofservice = "";
            var hireDateConvert = new Date(hiredate);
            var todayDate = new Date();
            if (nullcheck(hireDateConvert)) {
                var difference = todayDate.getTime() - hireDateConvert.getTime();
                yearofservice = (difference / (1000 * 60 * 60 * 24 * 365)).toFixed(2); // calculation of year of service
            }
            return yearofservice;
        } catch (ex) {
            log.error('year_of_service', 'year_of_service ' + ex);
        }
    }

    function Getmontgrosssalary(userId) {
        try {
            var monthly_gross = 0;
            var monthly_goross_three_times = 0;

            var searchObj = search.create({
                type: 'customrecord_pls_ctc',
                filters: [
                    ["custrecord_pls_ctc_employee.internalid", "anyof", userId]
                ],
                columns: [
                    search.createColumn({
                        name: 'custrecord_pls_ctc_monthly_gross'
                    })
                ]
            });

            var searchResult = searchObj.run();
            var searchResultRange = searchResult.getRange({
                start: 0,
                end: 1
            });

            if (searchResultRange.length > 0) {
                monthly_gross = searchResultRange[0].getValue({
                    name: 'custrecord_pls_ctc_monthly_gross'
                });
                monthly_goross_three_times = parseFloat(monthly_gross * 3).toFixed(2);
            }

            return monthly_goross_three_times;
        } catch (ex) {
            log.error('Getmontgrosssalary', 'Getmontgrosssalary ' + ex);
        }
    }

    function checkcloaninyear(userId) {
        try {
            var loan_App_date = '';
            var loan_searchResult = search.create({
                type: 'customrecord_pls_emploanapplication',
                filters: [
                    ["custrecord_pls_emprefrence", "anyof", userId],
                    "AND",
                    ["custrecord_pls_ela_loancategory", "anyof", 6]
                    //"AND",
                    //["custrecord_pls_ela_loanstatus", "anyof", "5"]
                ],
                columns: [
                    search.createColumn({
                        name: 'custrecord_pls_ela_loandate'
                    })
                ]
            }).run().getRange({
                start: 0,
                end: 1
            });

            if (loan_searchResult.length > 0) {
                loan_App_date = loan_searchResult[0].getValue({
                    name: 'custrecord_pls_ela_loandate'
                });

                var loan_app_date_convert = new Date(loan_App_date);
                var next_date = new Date(loan_app_date_convert.setMonth(loan_app_date_convert.getMonth() + 24));

            }
            return loan_App_date;
        } catch (ex) {
            log.error('checkcloaninyear', 'checkcloaninyear ' + ex);
        }
    }
    function getEmpcalendardates(userId, calenderId) {
        try {
            var recs = [];
            var employeeSearch = search.create({
                type: search.Type.EMPLOYEE,
                filters: [
                    ["internalid", "anyof", userId],
                    "AND",
                    ["custentity_pls_emp_workcalender", "anyof", 4]
                ],
                columns: [
                    search.createColumn({
                        name: 'custrecord_pls_calen_startdate',
                        join: 'CUSTENTITY_PLS_EMP_WORKCALENDER'
                    }),
                    search.createColumn({
                        name: 'custrecord_pls_calen_enddate',
                        join: 'CUSTENTITY_PLS_EMP_WORKCALENDER'
                    })
                ]
            }).run().getRange({
                start: 0,
                end: 1000
            });

            if (employeeSearch.length > 0) {
                employeeSearch.forEach(function (result) {
                    var rec = {
                        "startDate": result.getValue({
                            name: 'custrecord_pls_calen_startdate',
                            join: 'CUSTENTITY_PLS_EMP_WORKCALENDER'
                        }),
                        "endDate": result.getValue({
                            name: 'custrecord_pls_calen_enddate',
                            join: 'CUSTENTITY_PLS_EMP_WORKCALENDER'
                        })
                    }
                    log.debug("datelist", JSON.stringify(rec));
                    recs.push(rec);
                });
            }
            return recs;
        } catch (ex) {
            log.error('getEmpcalendardates', 'getEmpcalendardates ' + ex);
        }
    }

    function ListofSubsidary(dataIn) {
        try {
            var filter = [];
            filter.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));
            var columns = [];
            columns.push(search.createColumn({
                name: 'name'
            }));
            columns.push(search.createColumn({
                name: 'internalid'
            }));
            var subsidiarySearch = search.create({
                type: search.Type.SUBSIDIARY,
                filters: filter,
                columns: columns
            });
            var subsidiarySearchResult = subsidiarySearch.run();
            var subsidiarySearchResultRange = subsidiarySearchResult.getRange({
                start: 0,
                end: 1000
            });
            var subsidiaryList = [];
            subsidiarySearchResultRange.forEach(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                subsidiaryList.push(rec)
            });

            var data = {
                "subsidiaryList": subsidiaryList,
                "error": null
            };
            return data;
        } catch (ex) {
            log.error('ListofSubsidary', 'ListofSubsidary' + ex);
        }
    }


    function getEmployeeDetailsonPageLoad(dataIn) {
        try {

            var employeeDetails = [];
            var empSearch = search.create({
                type: search.Type.EMPLOYEE,
                filters: [
                    ['internalid', 'is', dataIn.userId]
                ],
                columns: [
                    'internalid',
                    'altname',
                    'subsidiary',
                    'custentity_pls_emp_workingshift',
                    'supervisor'
                ]
            });

            var searchResults = empSearch.run();
            var searchResult = searchResults.getRange({
                start: 0,
                end: 1
            });

            if (searchResult.length > 0) {
                for (var j = 0; j < searchResult.length; j++) {
                    var shiftid = searchResult[j].getValue("custentity_pls_emp_workingshift");
                    if (nullcheck(shiftid)) {
                        var shiftclockin = search.lookupFields({
                            type: 'customrecord_pls_shiftmaster',
                            id: shiftid,
                            columns: ['custrecord_server_scheduled_in']
                        }).custrecord_server_scheduled_in;
                        var shiftclockout = search.lookupFields({
                            type: 'customrecord_pls_shiftmaster',
                            id: shiftid,
                            columns: ['custrecord_server_scheduled_out']
                        }).custrecord_server_scheduled_out;


                    }
                    var getResultArr = {
                        "id": searchResult[j].getValue("internalid"),
                        "name": searchResult[j].getValue("altname"),
                        "subsidiary": searchResult[j].getValue("subsidiary"),
                        "shiftId": shiftid,
                        "inTime": shiftclockin,
                        "outTime": shiftclockout,
                        "supervisorName": searchResult[j].getText("supervisor"),
                        "supervisorId": searchResult[j].getValue("supervisor")
                    }
                    employeeDetails.push(getResultArr);
                }
            }
            log.debug("employeeDetails", JSON.stringify(employeeDetails));
            var data = {
                "employeeDetails": employeeDetails
            };
            return data;
        } catch (e) {
            log.error("Error in getEmployeeDetailsOnPageLoad", e);
            return {
                "error": e.message
            };
        }
    }


    function getTaskListEdit(dataIn) {
        try {
            var taskList = [];
            var taskSearch = search.create({
                type: 'projecttask',
                filters: [
                    //  ["comapny", "anyOf", projectId], "AND",
                    ['status', 'anyof', 'PROGRESS', 'NOTSTART'],
                    'AND',
                    ['ismilestone', 'is', 'F'],
                    "AND",
                    ["job.subsidiary", "anyof", dataIn.hhdSubsidiaryValue]
                ],
                columns: [
                    search.createColumn({
                        name: 'internalid',
                        sort: search.Sort.DESC
                    }),
                    search.createColumn({
                        name: 'title'
                    })
                ]
            });

            var searchResults = taskSearch.run();
            var searchResult = searchResults.getRange({
                start: 0,
                end: 1000
            });

            if (searchResult.length > 0) {
                for (var j = 0; j < searchResult.length; j++) {
                    var getResultArr = {
                        "id": searchResult[j].getValue('internalid'),
                        "name": searchResult[j].getValue('title')
                    }
                    taskList.push(getResultArr);
                }
            }
            //   log.debug("taskList", JSON.stringify(taskList))
            var data = {
                "taskList": taskList
            };
            return data;
        } catch (ex) {
            log.error('getTaskListEdit', ex);
        }
    }

    function getEmployeeDetails(dataIn) {
        try {
            var employeeId = dataIn.empId;

            var employeeDetails = [];
            var empSearch = search.create({
                type: search.Type.EMPLOYEE,
                filters: [
                    ['internalid', 'anyof', employeeId]
                ],
                columns: [
                    search.createColumn({
                        name: 'internalid'
                    }),
                    search.createColumn({
                        name: 'altname'
                    }),
                    search.createColumn({
                        name: 'subsidiary'
                    }),
                    search.createColumn({
                        name: 'custentity_pls_emp_workingshift'
                    }),
                    search.createColumn({
                        name: 'custrecord_pls_shift_scheduledin',
                        join: 'CUSTENTITY_PLS_EMP_WORKINGSHIFT'
                    }),
                    search.createColumn({
                        name: 'custrecord_pls_shift_schedulout',
                        join: 'CUSTENTITY_PLS_EMP_WORKINGSHIFT'
                    }),
                    search.createColumn({
                        name: 'supervisor'
                    })
                ]
            });

            var searchResults = empSearch.run();
            var searchResult = searchResults.getRange({
                start: 0,
                end: 1000
            });

            if (searchResult.length > 0) {
                for (var j = 0; j < searchResult.length; j++) {
                    var shiftid = searchResult[j].getValue("custentity_pls_emp_workingshift");
                    if (nullcheck(shiftid)) {
                        var shiftclockin = search.lookupFields({
                            type: 'customrecord_pls_shiftmaster',
                            id: shiftid,
                            columns: ['custrecord_server_scheduled_in']
                        }).custrecord_server_scheduled_in;
                        var shiftclockout = search.lookupFields({
                            type: 'customrecord_pls_shiftmaster',
                            id: shiftid,
                            columns: ['custrecord_server_scheduled_out']
                        }).custrecord_server_scheduled_out;


                    }
                    var getResultArr = {
                        "id": searchResult[j].getValue('internalid'),
                        "name": searchResult[j].getValue('altname'),
                        "subsidiary": searchResult[j].getValue('subsidiary'),
                        "shiftId": shiftid,
                        "inTime": shiftclockin,
                        "outTime": shiftclockout,
                        "supervisorName": searchResult[j].getText('supervisor'),
                        "supervisorId": searchResult[j].getValue('supervisor')
                    }
                    employeeDetails.push(getResultArr);
                }
            }

            log.debug('employeeDetails', JSON.stringify(employeeDetails));
            var data = {
                "employeeDetails": employeeDetails
            };
            return data;
        } catch (ex) {
            log.error('getEmployeeDetails', ex);
        }
    }

    function getTaskList(projectId) {
        try {
            var taskList = [];
            var filters = [];

            // ✅ Add project filter only if projectId is present
            if (projectId) {
                filters.push(["company", "anyof", projectId]);
                filters.push("AND");
            }

            // Task status filter
            filters.push(
                ["status", "anyof", ["PROGRESS", "NOTSTART"]],
                "AND",
                ["ismilestone", "is", "F"]
            );

            var taskSearch = search.create({
                type: 'projecttask',
                filters: filters,
                columns: [
                    search.createColumn({ name: 'internalid' }),
                    search.createColumn({ name: 'title' })
                ]
            });

            var searchResults = taskSearch.run();
            var searchResult = searchResults.getRange({
                start: 0,
                end: 1000
            });

            if (searchResult && searchResult.length > 0) {
                for (var j = 0; j < searchResult.length; j++) {
                    taskList.push({
                        id: searchResult[j].getValue('internalid'),
                        name: searchResult[j].getValue('title')
                    });
                }
            }

            return {
                taskList: taskList
            };

        } catch (ex) {
            log.error("getTaskList", ex.message || ex);
            return {
                taskList: [],
                error: ex.message
            };
        }
    }




    function getEmployeeListForApproval(dataIn) {
        try {
            var employeeList = [];
            var empSearch = search.create({
                type: search.Type.EMPLOYEE,
                filters: [
                    ["isinactive", "is", "F"],
                    "AND",
                    ["employeestatus", "noneof", 8],
                    "AND",
                    ["supervisor", "anyof", dataIn.userId]
                ],
                columns: [
                    search.createColumn({ name: "internalid" }),
                    search.createColumn({ name: "entityid" }),
                    search.createColumn({ name: "altname" })
                ]
            });
            var searchResults = empSearch.run();
            var results = searchResults.getRange({ start: 0, end: 50 });
            if (results.length > 0) {
                for (var j = 0; j < results.length; j++) {
                    var getResultArr = {
                        "id": results[j].getValue("internalid"),
                        "name": results[j].getValue("entityid") + ' ' + results[j].getValue("altname")
                    }
                    employeeList.push(getResultArr);
                }
            }
            var data = {
                "employeeList": employeeList
            };
            return data;
        } catch (e) {
            log.error("Error in getEmployeeListForApproval", e);
            throw e;
        }
    }

    function getSuperviorListForApproval(dataIn) {
        try {
            var superviserList = [];
            var employeeSearch = search.create({
                type: search.Type.EMPLOYEE,
                filters: [
                    ["isinactive", "is", "F"],
                    "AND",
                    ["supervisor", "noneof", "@NONE@"]
                ],
                columns: [
                    search.createColumn({
                        name: "supervisor",
                        summary: search.Summary.GROUP
                    })
                ]
            });
            var searchResults = employeeSearch.run();
            var results = searchResults.getRange({ start: 0, end: 50 });
            log.debug("results-super", JSON.stringify(results))
            if (results.length > 0) {
                for (var j = 0; j < results.length; j++) {
                    var getResultArr = {
                        "id": results[j].getValue({
                            name: "supervisor",
                            summary: search.Summary.GROUP
                        }),
                        "name": results[j].getText({
                            name: "supervisor",
                            summary: search.Summary.GROUP
                        })
                    }
                    superviserList.push(getResultArr);
                }
            }
            var data = {
                "superviserList": superviserList
            };
            return data;
        } catch (e) {
            log.error("Error in getSuperviorListForApproval", e);
            throw e;
        }
    }

    function checkleave(date, dataIn) {
        try {
            var filters = [
                ["custrecord_pls_attan_empdate", "on", date],
                "AND",
                ["isinactive", "is", "F"],
                "AND",
                ["custrecord_pls_attan_empstatus", "anyof", "10", "7"],
                "AND",
                ["custrecord_pls_attan_refleaverec", "noneof", "@NONE@"],
                "AND",
                ["custrecord_pls_attan_empname", "anyof", dataIn.userId]
            ];
            var columns = [
                search.createColumn({
                    name: 'internalid'
                })
            ];
            var otleaves = search.create({
                type: 'customrecord_pls_attendace',
                filters: filters,
                columns: columns
            }).run().getRange({
                start: 0,
                end: 1
            });
            if (otleaves && otleaves.length > 0) {
                return true;
            } else {
                return false;
            }
        } catch (ex) {
            log.error('checkleave', ex);
        }
    }

    function isPublicHoliday(date, dataIn) {
        try {
            var filters = [
                ["custrecord_pls_holiday_date", "on", date],
                "AND",
                ["isinactive", "is", "F"]
            ];
            var columns = [
                search.createColumn({
                    name: 'internalid'
                }),
                search.createColumn({
                    name: 'custrecord_pls_holiday_descript'
                })
            ];
            var searchResults = search.create({
                type: 'customrecord_pls_publicholiday',
                filters: filters,
                columns: columns
            }).run().getRange({
                start: 0,
                end: 1
            });
            if (searchResults && searchResults.length > 0) {
                return true;
            } else {
                return false;
            }
        } catch (ex) {
            log.error('isPublicHoliday', ex);
        }
    }

    function chckotresults(date, dataIn) {
        try {
            var filters = [
                ["custrecord_pls_ot_request_date", "on", date],
                "AND",
                ["isinactive", "is", "F"],
                "AND",
                ["custrecord_pls_ot_request_empl", "anyof", dataIn.userId]
            ];
            var columns = [
                search.createColumn({
                    name: 'internalid'
                })
            ];
            var otresults = search.create({
                type: 'customrecord_pls_ot_request_by_employee',
                filters: filters,
                columns: columns
            }).run().getRange({
                start: 0,
                end: 1
            });
            if (otresults && otresults.length > 0) {
                return true;
            } else {
                return false;
            }
        } catch (ex) {
            log.error('chckotresults', ex);
        }
    }

    function checksubOrdinateleave(date, employeeId) {
        try {
            var filters = [
                ["custrecord_pls_attan_empdate", "on", date],
                "AND",
                ["isinactive", "is", "F"],
                "AND",
                ["custrecord_pls_attan_empstatus", "anyof", "10", "7"],
                "AND",
                ["custrecord_pls_attan_refleaverec", "noneof", "@NONE@"],
                "AND",
                ["custrecord_pls_attan_empname", "anyof", employeeId]
            ];
            var columns = [
                search.createColumn({
                    name: 'internalid'
                })
            ];
            var otleaves = search.create({
                type: 'customrecord_pls_attendace',
                filters: filters,
                columns: columns
            }).run().getRange({
                start: 0,
                end: 1
            });
            if (otleaves && otleaves.length > 0) {
                return true;
            } else {
                return false;
            }
        } catch (ex) {
            log.error('checksubOrdinateleave', ex);
        }
    }

    function chckotSubordinateresults(date, employeeId) {
        try {

            var filters = [
                ["custrecord_pls_ot_request_date", "on", date],
                "AND",
                ["isinactive", "is", "F"],
                "AND",
                ["custrecord_pls_ot_request_empl", "anyof", employeeId]
            ];
            var columns = [
                search.createColumn({
                    name: 'internalid'
                })
            ];
            var otresults = search.create({
                type: 'customrecord_pls_ot_request_by_employee',
                filters: filters,
                columns: columns
            }).run().getRange({
                start: 0,
                end: 1
            });
            if (otresults && otresults.length > 0) {
                return true;
            } else {
                return false;
            }
        } catch (ex) {
            log.error('chckotSubordinateresults', ex);
        }
    }

    function loadMissPuncEntriesCalneder(dataIn) {
        try {
            var filter = [];
            var columns = [];
            var recs = [];

            filter.push(search.createFilter({
                name: 'internalid',
                operator: search.Operator.IS,
                values: dataIn.userId
            }));

            columns.push(search.createColumn({
                name: 'internalid',
                sort: search.Sort.ASC
            }));
            columns.push(search.createColumn({
                name: 'internalid'
            }));
            columns.push(search.createColumn({
                name: 'custrecord_visit_emp_name'
            }));
            columns.push(search.createColumn({
                name: 'custrecord_visit_entry_type'
            }));
            columns.push(search.createColumn({
                name: 'custrecord_visit_entry_in_time'
            }));
            columns.push(search.createColumn({
                name: 'custrecord_visit_entry_out_date'
            }));
            columns.push(search.createColumn({
                name: 'custrecord_pls_empmisspuintime'
            }));
            columns.push(search.createColumn({
                name: 'custrecord_pls_empmissedouttime'
            }));
            columns.push(search.createColumn({
                name: 'custrecord_pls_visit_entry_approvalstatu'
            }));

            var results = search.create({
                type: 'customrecord_emp_visit_entry',
                filters: filter,
                columns: columns
            }).run().getRange({ start: 0, end: 1000 });

            if (results) {
                results.forEach(function (result) {
                    var backgroundColor = '008000';
                    var statusValue = result.getValue('custrecord_pls_visit_entry_approvalstatu');
                    if (statusValue == 1) {
                        backgroundColor = "#21618C";
                    }
                    if (statusValue == 2) {
                        backgroundColor = "#008000";
                    }

                    var cstart = convertDate(result.getValue('custrecord_visit_entry_in_time'));
                    var cend = convertDate(result.getValue('custrecord_visit_entry_out_date'));
                    var recj = {
                        "id": result.id,
                        "description": result.getValue("custrecord_pls_empmissedouttime"),
                        "location": result.getValue("custrecord_pls_empmisspuintime"),
                        "Status": result.getText('custrecord_pls_visit_entry_approvalstatu'),
                        "title": "Miss-Punch Details",
                        "start": cstart,
                        "end": cend,
                        "NetHours": "",
                        "allDay": true,
                        "backgroundColor": backgroundColor,
                        "borderColor": "#f39c12",
                    }
                    recs.push(recj)
                });
            }

            return recs;
        } catch (ex) {
            log.error('loadMissPuncEntriesCalneder', ex);
        }
    }

    function loadtrainingallocationdetail(dataIn) {
        try {
            var filter = [];
            var columns = [];
            var recs = [];

            filter.push(search.createFilter({
                name: 'custrecord_training_employee_name',
                operator: search.Operator.IS,
                values: dataIn.userId
            }));
            filter.push(search.createFilter({
                name: 'custrecord_trainee_child_present',
                operator: search.Operator.IS,
                values: 'T'
            }));
            filter.push(search.createFilter({
                name: 'custrecord_training_traning_prog_status',
                join: 'CUSTRECORD_TRAINING_REF_ID',
                operator: search.Operator.ANYOF,
                values: '12'
            }));

            columns.push(search.createColumn({
                name: 'internalid',
                sort: search.Sort.ASC
            }));
            columns.push(search.createColumn({
                name: 'internalid'
            }));
            columns.push(search.createColumn({
                name: 'custrecord_training_employee_name'
            }));
            columns.push(search.createColumn({
                name: 'custrecord_training_traning_title',
                join: 'CUSTRECORD_TRAINING_REF_ID'
            }));
            columns.push(search.createColumn({
                name: 'custrecord_training_start_time',
                join: 'CUSTRECORD_TRAINING_REF_ID'
            }));
            columns.push(search.createColumn({
                name: 'custrecord_training_end_time',
                join: 'CUSTRECORD_TRAINING_REF_ID'
            }));
            columns.push(search.createColumn({
                name: 'custrecord_pls_internaltrainername',
                join: 'CUSTRECORD_TRAINING_REF_ID'
            }));
            columns.push(search.createColumn({
                name: 'custrecord_training_training_date',
                join: 'CUSTRECORD_TRAINING_REF_ID'
            }));
            columns.push(search.createColumn({
                name: 'custrecord_trainee_child_present'
            }));
            columns.push(search.createColumn({
                name: 'custrecord_trainee_child_absent'
            }));

            var results = search.create({
                type: 'customrecord_training_child_trainee',
                filters: filter,
                columns: columns
            }).run().getRange({ start: 0, end: 1000 });

            if (results) {
                results.forEach(function (result) {
                    var backgroundColor = '008000';
                    var present = result.getValue('custrecord_trainee_child_present');
                    var absent = result.getValue('custrecord_trcustrecord_trainee_child_absentainee_child_present');
                    if (present === true) {
                        backgroundColor = "#21618C";
                    }
                    if (absent === true) {
                        backgroundColor = "#008000";
                    }

                    var cstart = convertDate(result.getValue("custrecord_training_training_date", "CUSTRECORD_TRAINING_REF_ID"));
                    var cend = convertDate(result.getValue("custrecord_training_training_date", "CUSTRECORD_TRAINING_REF_ID"));
                    var recj = {
                        "id": result.id,
                        "starttime": result.getValue("custrecord_training_start_time", "CUSTRECORD_TRAINING_REF_ID"),
                        "endtime": result.getValue("custrecord_training_end_time", "CUSTRECORD_TRAINING_REF_ID"),
                        "trainername": result.getText("custrecord_pls_internaltrainername", "CUSTRECORD_TRAINING_REF_ID"),
                        "trainingTitle": result.getValue("custrecord_training_traning_title", "CUSTRECORD_TRAINING_REF_ID"),
                        "externaltryner": result.getValue("custrecord_pls_external_trainer", "CUSTRECORD_TRAINING_REF_ID"),
                        "title": "Training Details",
                        "start": cstart,
                        "end": cend,
                        "NetHours": "",
                        "allDay": true,
                        "backgroundColor": backgroundColor,
                        "borderColor": "#f39c12",
                    }
                    recs.push(recj);
                });
            }

            return recs;
        } catch (ex) {
            log.error('loadtrainingallocationdetail', ex);
        }
    }

    function GetMonthList() {
        try {
            var getMonthListRecs = [];
            var customrecord_pls_monthSearch = search.create({
                type: 'customrecord_pls_month',
                filters: [
                    ['isinactive', 'is', 'F']
                ],
                columns: [
                    'name',
                    'internalid'
                ]
            }).run().getRange({ start: 0, end: 1000 });

            if (customrecord_pls_monthSearch) {
                customrecord_pls_monthSearch.forEach(function (result) {
                    var getResultArr = {
                        "id": result.id,
                        "name": result.getValue("name")
                    }
                    getMonthListRecs.push(getResultArr);
                });
            }

            var data = {
                "allmonthlist": getMonthListRecs,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('GetMonthList', ex);
        }
    }

    function getYearListforattendance(dataIn) {
        try {
            var filter = [];
            var getYearListRecs = [];

            filter.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: 'F'
            }));

            var yearListResult = search.create({
                type: 'customrecord_pls_year',
                filters: filter,
                columns: [
                    'name',
                    'internalid'
                ]
            }).run().getRange({ start: 0, end: 1000 });

            if (yearListResult) {
                yearListResult.forEach(function (result) {
                    var getResultArr = {
                        "yearId": result.id,
                        "yearName": result.getValue("name")
                    }
                    getYearListRecs.push(getResultArr);
                });
            }

            var data = {
                "YearList": getYearListRecs
            };

            return data;
        } catch (ex) {
            log.error('getYearListforattendance', ex);
        }
    }

    function getYearListid() {
        try {
            var filter = [];
            var columns = [];
            var yearinternalid = '';

            filter.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: 'F'
            }));

            var yearListResult = search.create({
                type: 'customrecord_pls_year',
                filters: filter,
                columns: [
                    'name',
                    'internalid'
                ]
            }).run().getRange({ start: 0, end: 1000 });

            if (yearListResult) {
                yearListResult.forEach(function (result) {
                    var yearName = result.getValue("name");
                    var date = new Date();
                    var nowdate = new Date(date);
                    var monthStartDay = new Date(nowdate.getFullYear(), nowdate.getMonth(), 1);
                    var start_year = monthStartDay.getFullYear();
                    if (start_year == yearName) {
                        yearinternalid = result.id;
                    }
                });
            }

            return yearinternalid;
        } catch (ex) {
            log.error('getYearListid', ex);
        }
    }

    function savesearchforcount(dataIn) {
        try {
            var AttendanceStatusCount = [];
            var filters_ot = [];

            var startdate = dataIn.startdate;
            var enddate = dataIn.enddate;

            if (nullCheck(startdate) && nullCheck(enddate)) {
                filters_ot.push(search.createFilter({
                    name: 'custrecord_visit_entry_in_time',
                    operator: search.Operator.WITHIN,
                    values: [startdate, enddate]
                }));
                filters_ot.push(search.createFilter({
                    name: 'custrecord_pls_attend_empname',
                    operator: search.Operator.ANYOF,
                    values: dataIn.userId
                }));

                var transactionSearch_ot = search.create({
                    type: 'customrecord_pls_emp_daily_atte',
                    filters: filters_ot,
                    columns: ['custrecord_visit_entry_in_time', 'custrecord_pls_attend_empname']
                }).run().getRange({
                    start: 0,
                    end: 1000
                });

                var results_ot = transactionSearch_ot;
                var allcolumn_ot = results_ot[0].columns;

                var abcent = 0,
                    present = 0,
                    WeeklyOff = 0,
                    paidLeave = 0,
                    LossofPay = 0;
                var Holiday = 0;
                var lableArr = [],
                    valueArr = [],
                    colorCodeArr = [];

                for (var col_i = 0; col_i < results_ot.length; col_i++) {
                    var allcolumn_ot = results_ot[col_i].columns;
                    for (var sp = 0; sp < allcolumn_ot.length; sp++) {
                        // log.debug("DEBUG", col_i + " - Line Data", allcolumn_ot[sp].label + " " + results_ot[col_i].getValue(allcolumn_ot[sp]));

                        switch (allcolumn_ot[sp].label) {
                            case "Absent":
                                abcent = results_ot[col_i].getValue(allcolumn_ot[sp]);
                                break;
                            case "Present":
                                present = results_ot[col_i].getValue(allcolumn_ot[sp]);
                                break;
                            case "WeeklyOff":
                                WeeklyOff = results_ot[col_i].getValue(allcolumn_ot[sp]);
                                break;
                            case "LossofPay":
                                LossofPay = results_ot[col_i].getValue(allcolumn_ot[sp]);
                                break;
                            case "Paid Leave":
                                paidLeave = results_ot[col_i].getValue(allcolumn_ot[sp]);
                                break;
                            case "Holiday":
                                Holiday = results_ot[col_i].getValue(allcolumn_ot[sp]);
                                break;
                        }
                        if (results_ot[col_i].getValue(allcolumn_ot[sp]) > 0) {
                            lableArr.push(allcolumn_ot[sp].label);
                            valueArr.push(results_ot[col_i].getValue(allcolumn_ot[sp]));
                            // colorCodeArr.push(getColorCode(allcolumn_ot[sp].label));
                        }
                    }
                    var leaveArr = {
                        "lableArr": lableArr,
                        "valueArr": valueArr,
                        // "colorCodeArr": colorCodeArr
                    };
                    AttendanceStatusCount.push(leaveArr);
                }

                // function getColorCode(leaveName) {
                // 	var colorCodeObj = {
                // 		"Absent": "red",
                // 		"Present": "green"
                // 	};
                // 	return colorCodeObj[leaveName];
                // }
            }

            return AttendanceStatusCount;
        } catch (ex) {
            log.error("savesearchforcount", "savesearchforcount" + JSON.stringify(ex));
        }
    }

    function Getevaluationtypelist() {
        try {
            var filters = [];
            var columns = [];
            var evaluationTypeList = [];

            columns = [
                search.createColumn({
                    name: 'name',
                    sort: search.Sort.ASC
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customlist_plsevaluation_staus',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                evaluationTypeList.push(rec);
                return true;
            });

            var data = {
                "evaluationTypeList": evaluationTypeList,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('GetEvaluationTypeList', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }

    function GetFeedbackList() {
        try {
            var filters = [];
            var columns = [];
            var feedbackList = [];

            columns = [
                search.createColumn({
                    name: 'name',
                    sort: search.Sort.ASC
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customlist_pls_empfeedbackans',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                feedbackList.push(rec);
                return true;
            });

            var data = {
                "feedbackList": feedbackList,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('GetFeedbackList', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }
    function getShiftListdty(subsi) {
        var shiftList = [];

        var shiftSearch = search.create({
            type: 'customrecord_pls_shiftmaster',
            filters:
                [
                    ["custrecord_pls_shift_master_country", "anyof", subsi],
                    "AND",
                    ['isinactive', 'is', 'F']
                ],
            columns: [
                search.createColumn({ name: 'internalid' }),
                search.createColumn({ name: 'name' }) // you can also set sort here if needed
                // search.createColumn({ name: 'custrecord_pls_shift_scheduledin' }),
                // search.createColumn({ name: 'custrecord_pls_shift_schedulout' })
            ]
        });

        var pagedResults = shiftSearch.runPaged({
            pageSize: 1000
        });

        pagedResults.pageRanges.forEach(function (pageRange) {
            var page = pagedResults.fetch({ index: pageRange.index });
            page.data.forEach(function (result) {
                shiftList.push({
                    id: result.getValue({ name: 'internalid' }),
                    name: result.getValue({ name: 'name' })
                    // timeIn: result.getValue({ name: 'custrecord_pls_shift_scheduledin' }),
                    // timeOut: result.getValue({ name: 'custrecord_pls_shift_schedulout' })
                });
            });
        });

        var data = {
            "shiftList": shiftList
        };
        return data;
    }
    function getShiftTypeListdty() {
        var shiftTypeList = [];

        var shiftTypeSearch = search.create({
            type: 'customlist_plsemployeeshifttype',
            filters: [
                ['isinactive', 'is', 'F']
            ],
            columns: [
                search.createColumn({ name: 'internalid' }),
                search.createColumn({ name: 'name', sort: search.Sort.ASC }) // setSort(false) is default
            ]
        });

        var results = shiftTypeSearch.run().getRange({ start: 0, end: 1000 });

        if (results && results.length > 0) {
            for (var j = 0; j < results.length; j++) {
                var getResultArr = {
                    id: results[j].getValue({ name: 'internalid' }),
                    name: results[j].getValue({ name: 'name' })
                };
                shiftTypeList.push(getResultArr);
            }
        }

        var data = {
            "shiftTypeList": shiftTypeList
        };
        return data;
    }
    function getShiftCatListdty() {

        var shiftCatList = [];

        var shiftCatSearch = search.create({
            type: 'customlist_pls_shiftcat',
            filters: [
                ['isinactive', 'is', 'F']
            ],
            columns: [
                search.createColumn({ name: 'internalid' }),
                search.createColumn({ name: 'name', sort: search.Sort.ASC }) // default sort
            ]
        });

        var results = shiftCatSearch.run().getRange({ start: 0, end: 1000 });

        if (results && results.length > 0) {
            for (var j = 0; j < results.length; j++) {
                var getResultArr = {
                    id: results[j].getValue({ name: 'internalid' }),
                    name: results[j].getValue({ name: 'name' })
                };
                shiftCatList.push(getResultArr);
            }
        }

        var data = {
            "shiftCatList": shiftCatList
        };
        return data;
    }
    function getEmployeeListForApproval2(dataIn) {
        var employeeList = [];

        var empSearch = search.create({
            type: "employee",
            filters: [
                ["isinactive", "is", "F"],
                "AND",
                ["supervisor", "anyof", dataIn.userId]
            ],
            columns: [
                search.createColumn({ name: "internalid" })
            ]
        });

        var results = empSearch.run().getRange({ start: 0, end: 1000 });

        if (results && results.length > 0) {
            for (var j = 0; j < results.length; j++) {
                var getResultArr = {
                    id: results[j].getValue({ name: "internalid" })
                };
                employeeList.push(getResultArr);
            }
        }

        var data = {
            "employeeList": employeeList
        };
        return data;
    }
    function getEmployeeListofsupervisor(Superv) {
        var employeeList = [];
        var empids = [];
        var empSearch = search.create({
            type: search.Type.EMPLOYEE,
            filters: [
                ['isinactive', 'is', 'F'],
                'AND',
                ['supervisor', 'anyof', Superv]
            ],
            columns: [
                search.createColumn({ name: 'internalid' }),
                search.createColumn({ name: 'entityid' }),
                search.createColumn({ name: 'firstname' }),
                search.createColumn({ name: 'lastname' })
            ]
        }).run().getRange({ start: 0, end: 1000 });
        log.debug("empsearchfortimesheet", "empSearch- " + JSON.stringify(empSearch));
        if (empSearch && empSearch.length > 0) {
            for (var j = 0; j < empSearch.length; j++) {
                var getResultArr = {
                    "id": empSearch[j].getValue({ name: "internalid" }),
                    "name": empSearch[j].getValue({ name: "entityid" }) + " " +
                        empSearch[j].getValue({ name: "firstname" }) + " " +
                        empSearch[j].getValue({ name: "lastname" })
                };
                var ids = empSearch[j].getValue({ name: "internalid" });
                employeeList.push(getResultArr);
                empids.push(ids);
            }
        }
        var data = {
            "employeeList": employeeList,
            "empids": empids
        };
        return data;
    }
    function LeaveApplicationStatusList(dataIn) {
        try {
            var filters = [];
            var columns = [];
            var leaveapplicationStatusList = [];
            var filters = [
                ['isinactive', 'is', 'F'],
            ];
            columns = [
                search.createColumn({
                    name: 'name',
                    sort: search.Sort.ASC
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customlist_pls_leavaapstatus',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                leaveapplicationStatusList.push(rec);
                return true;
            });

            var data = {
                "LeaveapplicationStatusList": leaveapplicationStatusList,
                "error": null
            };

            log.debug("leaveapplicationStatusList", JSON.stringify(data));
            return data;
        } catch (ex) {
            log.error('LeaveApplicationStatusList', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }

    function GetAccountlist(dataIn) {
        try {

            var accountlist = [];

            var accountSearch = search.create({
                type: search.Type.ACCOUNT,
                filters: [
                    ['isinactive', 'is', 'F']
                ],
                columns: [
                    search.createColumn({ name: 'internalid' }),
                    search.createColumn({ name: 'number' }),
                    search.createColumn({ name: 'name' })
                ]
            });

            var pagedData = accountSearch.runPaged({ pageSize: 1000 });

            pagedData.pageRanges.forEach(function (pageRange) {

                var page = pagedData.fetch({ index: pageRange.index });

                page.data.forEach(function (result) {

                    accountlist.push({
                        id: result.getValue({ name: 'internalid' }),
                        name: result.getValue({ name: 'number' }) + " " + result.getValue({ name: 'name' })
                    });

                });

            });

            var data = {
                "accountlist": accountlist,
                "error": null
            };

            return data;

        } catch (ex) {

            log.error('GetAccountlist', ex);

            return {
                error: ex.message
            };
        }
    }

    function GetVendorlist(dataIn) {
        try {

            var vendorlist = [];

            var vendorSearch = search.create({
                type: search.Type.VENDOR,
                filters: [
                    ['isinactive', 'is', 'F']
                ],
                columns: [
                    search.createColumn({ name: 'internalid' }),
                    search.createColumn({ name: 'altname' })
                ]
            });

            var pagedData = vendorSearch.runPaged({ pageSize: 1000 });

            pagedData.pageRanges.forEach(function (pageRange) {

                var page = pagedData.fetch({ index: pageRange.index });

                page.data.forEach(function (result) {

                    vendorlist.push({
                        id: result.getValue({ name: 'internalid' }),
                        name: result.getValue({ name: 'altname' })
                    });

                });

            });

            var data = {
                "vendorlist": vendorlist,
                "error": null
            };

            return data;

        } catch (ex) {

            log.error('GetVendorlist', ex);

            return {
                error: ex.message
            };
        }
    }

    function GetCreditCardlist(dataIn) {
        try {

            var credtCardlist = [];

            var creditcardSearch = search.create({
                //type: "search.Type.ACCOUNT",
                type: "othername",
                filters: [
                    ["custentity_iscorporatecard", "is", "T"],
                    "AND",
                    ["isinactive", "is", "F"]
                ],
                columns: [
                    search.createColumn({ name: 'internalid' }),
                    search.createColumn({ name: 'companyname' })
                ]
            });

            var pagedData = creditcardSearch.runPaged({ pageSize: 1000 });

            pagedData.pageRanges.forEach(function (pageRange) {

                var page = pagedData.fetch({ index: pageRange.index });

                page.data.forEach(function (result) {

                    credtCardlist.push({
                        id: result.getValue({ name: 'internalid' }),
                        name: result.getValue({ name: 'companyname' })
                    });
                });
            });

            var data = {
                "credtCardlist": credtCardlist,
                "error": null
            };

            return data;

        } catch (ex) {

            log.error('GetCreditCardlist', ex);

            return {
                error: ex.message
            };
        }
    }

    function getLastValue(str) {
        if (!str || str.indexOf(':') === -1) {
            return str || '';
        }
        return str.substring(str.lastIndexOf(':') + 1).trim();
    }

    function getExpenseType(dataIn) {
        try {

            var ExpenseTypelist = [];

            var ExpenseTypeSearch = search.create({
                type: "customlist_pls_exptyplist",
                filters: [
                    ["isinactive", "is", "F"]
                ],
                columns: [
                    search.createColumn({ name: 'internalid' }),
                    search.createColumn({ name: 'name' })
                ]
            });

            var pagedData = ExpenseTypeSearch.runPaged({ pageSize: 1000 });

            pagedData.pageRanges.forEach(function (pageRange) {

                var page = pagedData.fetch({ index: pageRange.index });

                page.data.forEach(function (result) {

                    ExpenseTypelist.push({
                        id: result.getValue({ name: 'internalid' }),
                        name: result.getValue({ name: 'name' })
                    });
                });
            });

            var data = {
                "ExpenseTypelist": ExpenseTypelist,
                "error": null
            };

            return data;

        } catch (ex) {

            log.error('ExpenseTypelist', ex);

            return {
                error: ex.message
            };
        }
    }

    function ListTaxCode(dataIn) {
        try {
            var filters = [
                ['isinactive', 'is', 'F']
                , 'AND',
                ['custrecord_pls_tx_displayiness', 'is', 'T'], 'AND',
                ["subsidiary", "anyof", dataIn.hhdSubsidiaryValue]
            ];
            var columns = [
                search.createColumn({
                    name: 'rate'
                }),
                search.createColumn({
                    name: 'itemid'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var taxCodeSearch = search.create({
                type: 'salestaxitem',
                filters: filters,
                columns: columns
            });

            var taxCodeSearchResults = taxCodeSearch.run();
            var taxcodelist = [];

            taxCodeSearchResults.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('itemid'),
                    "rate": result.getValue('rate')
                }
                taxcodelist.push(rec);
                return true;
            });

            var data = {
                "taxcodelist": taxcodelist,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('ListTaxCode', ex);
        }
    }

    // 26-05-2026 start
    function compassionateLeaveList(dataIn) {
        try {
            var filters = [];
            var columns = [];
            var compassionateLis = [];

            filters.push(search.createFilter({
                name: 'isinactive',
                operator: search.Operator.IS,
                values: ['F']
            }));

            columns = [
                search.createColumn({
                    name: 'name'
                }),
                search.createColumn({
                    name: 'internalid'
                })
            ];

            var result_list = search.create({
                type: 'customlist_pls_campassionate_leavetpe',
                filters: filters,
                columns: columns
            }).run();

            result_list.each(function (result) {
                var rec = {
                    "id": result.getValue('internalid'),
                    "name": result.getValue('name')
                }
                compassionateLis.push(rec);
                return true;
            });

            var data = {
                "compossitionList": compassionateLis,
                "error": null
            };

            return data;
        } catch (ex) {
            log.error('compassionateLeaveList', 'Error occurred: ' + ex.message);
            return {
                "error": ex.message
            };
        }
    }
    // CR 26-05-2026 end
    return {
        GetFolderID: GetFolderID,
        GetFeedbackList: GetFeedbackList,
        Getevaluationtypelist: Getevaluationtypelist,
        savesearchforcount: savesearchforcount,
        GetMonthList: GetMonthList,
        getYearListid: getYearListid,
        getYearListforattendance: getYearListforattendance,
        loadtrainingallocationdetail: loadtrainingallocationdetail,
        loadMissPuncEntriesCalneder: loadMissPuncEntriesCalneder,
        chckotSubordinateresults: chckotSubordinateresults,
        checksubOrdinateleave: checksubOrdinateleave,
        chckotresults: chckotresults,
        isPublicHoliday: isPublicHoliday,
        checkleave: checkleave,
        getSuperviorListForApproval: getSuperviorListForApproval,
        getEmployeeListForApproval: getEmployeeListForApproval,
        getTaskList: getTaskList,
        getEmployeeDetails: getEmployeeDetails,
        getTaskListEdit: getTaskListEdit,
        getEmployeeDetailsonPageLoad: getEmployeeDetailsonPageLoad,
        ListofSubsidary: ListofSubsidary,
        ListofLocation: ListofLocation,
        getEmpcalendardates: getEmpcalendardates,
        checkcloaninyear: checkcloaninyear,
        Getmontgrosssalary: Getmontgrosssalary,
        year_of_service: year_of_service,
        getcountofeduloan: getcountofeduloan,
        getcountofadvnsalary: getcountofadvnsalary,
        LoanTypeList: LoanTypeList,
        GetNetsalary: GetNetsalary,
        ApplicationStatusList: ApplicationStatusList,
        GetEvaluationMethods: GetEvaluationMethods,
        Gettrainerlist: Gettrainerlist,
        GetEmployeeDesignations: GetEmployeeDesignations,
        Gettrainingtypelist: Gettrainingtypelist,
        GetEmployeetrainwishlist: GetEmployeetrainwishlist,
        Getsubjectlist: Getsubjectlist,
        Gettopiclist_ven_new: Gettopiclist_ven_new,
        defaultLoaddepartmenwiseemployee: defaultLoaddepartmenwiseemployee,
        Gettrainingforlist: Gettrainingforlist,
        Getfromdatelist_ven_new_load: Getfromdatelist_ven_new_load,
        Gettodatelist_ven_new_load: Gettodatelist_ven_new_load,
        Getsubjectlist_ven_new: Getsubjectlist_ven_new,
        GetTopiclist: GetTopiclist,
        getSubsidiary: getSubsidiary,
        GetTrainingModelist: GetTrainingModelist,
        GetFrequencylist: GetFrequencylist,
        Getinternaltypecontentlist: Getinternaltypecontentlist,
        Gettrainingaidslist: Gettrainingaidslist,
        Getexternaltypecontent: Getexternaltypecontent,
        ListDepartmentOKR: ListDepartmentOKR,
        getsecondndRatingAverage: getsecondndRatingAverage,
        ListofQuestion: ListofQuestion,
        ListEmployeeSubsidary: ListEmployeeSubsidary,
        getempstatuslist: getempstatuslist,
        Listofedu: Listofedu,
        ListCompanyObjectiveOKR: ListCompanyObjectiveOKR,
        getKpiRating: getKpiRating,
        getBandName: getBandName,
        get3rdachivementaverage: get3rdachivementaverage,
        getSelfRatingAverage: getSelfRatingAverage,
        getkraratinglist: getkraratinglist,
        listofmedicalstatus: listofmedicalstatus,
        ListofDocumentvaccinrtype: ListofDocumentvaccinrtype,
        ListofDocumentvaccinename: ListofDocumentvaccinename,
        Listofrelation: Listofrelation,
        listofempcoursetype: listofempcoursetype,
        ListofLannguage: ListofLannguage,
        Listofnationality: Listofnationality,
        Listofcoursetype: Listofcoursetype,
        Listofdependentgender: Listofdependentgender,
        Listofeducationlevel: Listofeducationlevel,
        Listofresidentialstatus: Listofresidentialstatus,
        Listofcustentity_pls_bankid: Listofcustentity_pls_bankid,
        Listofcustentity_pls_emp_workcalender: Listofcustentity_pls_emp_workcalender,
        Listofcustentity_pls_employement_type: Listofcustentity_pls_employement_type,
        Listofemployeestatus: Listofemployeestatus,
        Listofemployeetype: Listofemployeetype,
        Listofcustentity_pls_emppensionfundauth: Listofcustentity_pls_emppensionfundauth,
        Listofcustentity_pls_emp_industrainfund: Listofcustentity_pls_emp_industrainfund,
        Listofcustentity_pls_emp_ecansitf: Listofcustentity_pls_emp_ecansitf,
        ListofLangStatus: ListofLangStatus,
        ListofLangLevel: ListofLangLevel,
        Listofcustentity_pls_emppreferredcountry: Listofcustentity_pls_emppreferredcountry,
        getCountryList: getCountryList,
        ListofGender: ListofGender,
        getLocationList: getLocationList,
        getProjectList: getProjectList,
        tymtypelisting: tymtypelisting,
        ListofYesNo: ListofYesNo,
        ListofApprover: ListofApprover,
        ListofMaritalStatus: ListofMaritalStatus,
        missedpunchentrytypeload: missedpunchentrytypeload,
        ListofDepartment: ListofDepartment,
        loadEmployeeSuperviserList: loadEmployeeSuperviserList,
        getShiftListbydate: getShiftListbydate,
        getShiftList: getShiftList,
        indtaxregimelist: indtaxregimelist,
        itdecyearlist: itdecyearlist,
        getemplistforexpense: getemplistforexpense,
        getemplistforself: getemplistforself,
        get_tax_year_list: get_tax_year_list,
        getemplistforexpensewithoutusingfilter: getemplistforexpensewithoutusingfilter,
        GetCustomerList: GetCustomerList,
        ListofCategory: ListofCategory,
        getYearList: getYearList,
        ListofCurrency: ListofCurrency,
        getCheckBal: getCheckBal,
        loadLeaveTypes: loadLeaveTypes,
        GetHolidayList: GetHolidayList,
        GetHolidayListarray: GetHolidayListarray,
        getampmlist: getampmlist,
        getFileName: getFileName,
        getFileUrl: getFileUrl,
        getEntitlementRecordId: getEntitlementRecordId,
        PopulateLeaveBal: PopulateLeaveBal,
        getappliedleavecount: getappliedleavecount,
        getappliedhalfdayleavecount: getappliedhalfdayleavecount,
        getrequeteddays: getrequeteddays,
        ListofDocument: ListofDocument,
        subloadLeaveTypes: subloadLeaveTypes,
        IndiaTax_list: IndiaTax_list,
        ListofInvetmentdetail: ListofInvetmentdetail,
        loadcliniclList: loadcliniclList,
        compassionateLeaveList:compassionateLeaveList,
        DiagnoseList: DiagnoseList,
        clinicpannellist: clinicpannellist,
        Datefix: Datefix,
        getfirstreviweraverage: getfirstreviweraverage,
        GetEntitlemntrecordid: GetEntitlemntrecordid,
        getShiftListdty: getShiftListdty,
        getShiftTypeListdty: getShiftTypeListdty,
        getShiftCatListdty: getShiftCatListdty,
        getEmployeeListForApproval2: getEmployeeListForApproval2,
        getEmployeeListofsupervisor: getEmployeeListofsupervisor,
        LeaveApplicationStatusList: LeaveApplicationStatusList,
        GetAccountlist: GetAccountlist,
        GetVendorlist: GetVendorlist,
        GetCreditCardlist: GetCreditCardlist,
        getLastValue: getLastValue,
        getExpenseType: getExpenseType,
        ListTaxCode: ListTaxCode
    };
});
