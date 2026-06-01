/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(['N/record', 'N/search', 'N/email', 'N/url', 'N/log', 'N/config', 'N/file', 'N/crypto', 'N/runtime', 'N/format', './BenchmarkapiclientESS20.js', './LeavemanagemtESS20.js', './MomentESS20.js'],
    function (record, search, email, url, log, config, file, crypto, runtime, format, benchmark, Leavemanagemt, moment) {

        async function postRESTlet(dataIn) {
            var command = '', password = '';

            if (dataIn.hasOwnProperty('command'))
                command = dataIn.command;
            // log.debug("command123", command)
            // This command call - login page user valid or not,get forget password
            if (command == "LoginCredential") {

                var LoginUrl = url.resolveScript({
                    scriptId: 'customscript_nusmart_ess20_suit_login',
                    deploymentId: 'customdeploy_nusmart_ess20_suit_login',
                    returnExternalUrl: true
                });

                var filterExpression = [
                    ['email', 'is', dataIn.email],
                    'and',
                    ['custentity_leave_mgmt_access', 'is', 'T'],
                    'and',
                    ['isinactive', 'is', 'F']
                ];
                var columns = [
                    'internalid',
                    'email',
                    'firstname',
                    'lastname',
                    'custentity_app_password',
                    'image',
                    'subsidiary',
                    'custentity_tem_user_block',
                    'custentity_pass_createdby_emp',
                    'custentity_pls_country',
                    'custentity_reset_date_time',
                    'custentity_pass_expired_90_days'
                ];

                var employeeRecord = search.create({
                    type: search.Type.EMPLOYEE,
                    filters: filterExpression,
                    columns: columns
                }).run().getRange({ start: 0, end: 1 });

                if (dataIn.getforpass == "ForgetpasswordLogin") {

                    log.debug("dataIn.getforpass", dataIn.getforpass);
                    var companypref = config.load({ type: config.Type.COMPANY_PREFERENCES });
                    var passlength = companypref.getValue('MINPASSWORDLENGTH');
                    log.debug({ title: 'passlength-pref', details: passlength });
                    var NewPassword = GeneratePassword(passlength, true, true, true, true);
                    if (Leavemanagemt.nullCheck(employeeRecord) && Leavemanagemt.nullCheck(NewPassword)) {
                        var result = employeeRecord[0];
                        var EmpID = result.getValue('internalid');
                        var EmpIDemail = result.getValue('email');
                        var empname = result.getValue('firstname');

                        var GenPassSha256 = Leavemanagemt.SecureFunction(NewPassword);
                        log.debug("GenPassSha256", GenPassSha256);
                        try {
                            var resetDate = new Date();
                            resetDate.setDate(resetDate.getDate());
                            var resetDateString = resetDate.toString();
                            record.submitFields({
                                type: record.Type.EMPLOYEE,
                                id: EmpID,
                                values: {
                                    'custentity_app_password': GenPassSha256,
                                    'custentity_pass_createdby_emp': true,
                                    'custentity_pass_expired_90_days': false,
                                    'custentity_reset_date_time': resetDateString,
                                }
                            });

                            var emailSubject = "Password Reset Successful in Your Account";
                            var emailBody = "Dear " + empname + ", Your password has been changed successfully. Your Password id '" + NewPassword + "' ";

                            var employeeId = -5; // -5 is the internal id for the system user
                            email.send({
                                author: employeeId,
                                recipients: EmpID,
                                subject: emailSubject,
                                body: emailBody
                            });
                            var data = { "success": [{ "message": "Password Reset Successfully. Please check your Email" }], "failed": [] };
                            return new benchmark.objSuccess(data);
                        } catch (e) {
                            log.error('Error resetting password', e);
                            var data = { "success": [], "failed": [{ "message": "Failed to reset password. Please try again." }] };
                            return new benchmark.objSuccess(data);
                        }
                    } else {
                        var data = { "success": [], "failed": [{ "message": "Please check your Email" }] };
                        return new benchmark.objSuccess(data);
                    }
                } else if (!Leavemanagemt.nullCheck(employeeRecord)) {

                    var data = { "success": [], "failed": [{ "attempts": 0, "message": "Access is denied. You may not have the appropriate permissions to access the Application." }] };
                    return new benchmark.objSuccess(data);
                } else {
                    log.debug("check username and pass", "check username and password")

                    var result = employeeRecord[0];

                    var internalid = result.getValue('internalid');
                    log.debug("internalid123", internalid)
                    var blocktime = result.getValue('custentity_tem_user_block');
                    log.debug("blocktime.loginblock", blocktime)
                    var now2 = new Date();
                    var currenttime = String(now2.getTime());
                    log.debug("currenttime.loginblock", currenttime)
                    var checktime = isTimeDifferenceMoreThan5Minutes(blocktime, currenttime)
                    log.debug("checktime.loginblock", checktime)
                    if (dataIn.loginblock == 5 && blocktime == "") {
                        var data = {
                            "success": [],
                            "failed": [{
                                "attempts": 4,
                                "message": "Your Account is Blocked for 30 min"

                            }]
                        };
                        try {
                            record.submitFields({
                                type: record.Type.EMPLOYEE,
                                id: internalid,
                                values: {
                                    'custentity_tem_user_block': String(new Date().getTime())
                                }
                            });
                        } catch (e) {
                            log.error('Error blocking user account', e);
                        }

                        return new benchmark.objSuccess(data);

                    } else if (blocktime != "" && checktime === false) {

                        log.debug("in30 min", "in 30 min")
                        var data = {
                            "success": [],
                            "failed": [{
                                "attempts": 4,
                                "message": "Your Account is Blocked for 30 min"

                            }]
                        };
                        log.debug("blocktime123456", blocktime)
                        return new benchmark.objSuccess(data);
                    } else if (blocktime != "" && checktime === true) {
                        record.submitFields({
                            type: record.Type.EMPLOYEE,
                            id: internalid,
                            values: {
                                'custentity_tem_user_block': ""
                            }
                        });

                        var data = {
                            "success": [],
                            "failed": [{
                                "attempts": 0,
                                "message": "Your Account hasbeen UnBlocked Please do login!"

                            }]
                        };
                        log.debug("blocktime123456", blocktime)
                        return new benchmark.objSuccess(data);
                    } else {



                        var mail = result.getValue('email');
                        var cpfNo = result.getValue('custentity_app_password');
                        var hhdImagefile = result.getValue('image');
                        var SubsidiaryValue = result.getValue('subsidiary');
                        var passbyempcheck = result.getValue('custentity_pass_createdby_emp');
                        var checknintydays = result.getValue('custentity_reset_date_time');
                        var check90daysexp = result.getValue('custentity_pass_expired_90_days');

                        var companyInfo = config.load({ type: config.Type.COMPANY_INFORMATION });
                        var companyid = companyInfo.getValue('companyid');
                        var formsurl = companyInfo.getValue('appurl');

                        var imageURL = "";
                        if (Leavemanagemt.nullCheck(hhdImagefile)) {
                            var FileObj = file.load(hhdImagefile);
                            imageURL = formsurl + FileObj.url;
                        } else {
                            var defaultProfileId = searchDefualtUserProfile();
                            var FileObj = file.load(defaultProfileId);
                            log.debug("userimage", formsurl + FileObj.url)
                            imageURL = formsurl + FileObj.url;
                        }


                        var UserEnteredEmail = mail.toLowerCase();
                        var NetsuiteEmail = dataIn.email.toLowerCase();

                        if (Leavemanagemt.SecureFunction(dataIn.password).toLowerCase() === cpfNo.toLowerCase() && UserEnteredEmail === NetsuiteEmail && blocktime == "" && check90daysexp === false) {
                            log.debug("validate1", "validate " + moment().unix());
                            var MiddlewareUrl = url.resolveScript({
                                scriptId: 'customscript_nusmart_ess20_suit_ns_mid',
                                deploymentId: 'customdeploy__nusmart_ess20_suit_ns_mid',
                                returnExternalUrl: true
                            });
                            var bundleName = "suitebundle278808";
                            var NewURl = formsurl + "/c." + companyid + "/" + bundleName + "/";


                            var key = cpfNo.toLowerCase().substring(0, 5);
                            var key2 = cpfNo.substring(cpfNo.length - 5);
                            //  var checkvalidate = key + internalid + key2;

                            // Concurrent execution for independent operations
                            var startTime = new Date().getTime();
                            // log.audit("Starting concurrent operations", startTime);
                            var [LogoUrl, id, UrlDataExchange] = await Promise.all([
                                FunLogoUrl(SubsidiaryValue, formsurl, companyInfo.getValue('formlogo')),
                                searchDashboardURL(passbyempcheck, checknintydays, internalid),
                                GetExchngneturl(formsurl)
                            ]);
                            var endTime = new Date().getTime();
                            //  log.audit("Concurrent operations completed in: ", endTime);
                            log.audit("Taken time: ", ((endTime - startTime) / 1000));

                            log.debug("id-10220-Or-", id)
                            var dashurl = file.load(id).url;
                            // dashurl =formsurl +dashurl;
                            log.debug("dashurl", dashurl)
                            log.debug("UrlDataExchange", UrlDataExchange)
                            var companypref = config.load({ type: config.Type.COMPANY_PREFERENCES });
                            var sessiontym = companypref.getValue('IDLE_SESSION_TIMEOUT');
                            var data = {
                                "userId": internalid,
                                "companyid": companyid,
                                "formsurl": formsurl,
                                "companyname": companyInfo.getValue('companyname'),
                                "LogoUrl": LogoUrl,
                                "LoginUrl": LoginUrl,
                                "imageURL": imageURL,
                                "key": sessiontym,
                                "DashUrl": dashurl,
                                "Url": UrlDataExchange,
                                "MiddlewareUrl": MiddlewareUrl + '&ids=' + "vali123",
                                "NewURl": NewURl,
                                "error": null,
                                "success": [{ "message": "Valid Data" }],
                                "failed": []
                            };

                            var result = new benchmark.objSuccess(data);
                            log.debug("result123", JSON.stringify(result))
                            return result;
                        } else if (Leavemanagemt.SecureFunction(dataIn.password).toLowerCase() === cpfNo.toLowerCase() && UserEnteredEmail === NetsuiteEmail && blocktime == "" && check90daysexp === true) {
                            log.debug("hitting exp90", "hitting exp90")

                            var data = {
                                "success": [],
                                "failed": [{
                                    "exppass": 90,
                                    "message": 90

                                }]
                            };
                            return new benchmark.objSuccess(data);
                        }
                        else {

                            log.debug("hitting elese", "hitting else")

                            var data = {
                                "success": [],
                                "failed": [{
                                    "attempts": 1,
                                    "message": "Incorrect Password attempt" + "(" + dataIn.loginblock + ")" + "please try again!"

                                }]
                            };
                            return new benchmark.objSuccess(data);

                        }
                    }






                }
            }
            log.debug("flag", "flag194")
            try {
                if (dataIn.hasOwnProperty('userId')) {

                    var LoginUrl = dataIn.LoginUrl;
                    log.debug("LoginUrl123", LoginUrl);

                    var userId = dataIn.userId,
                        pass = dataIn.key;

                    if (!userId || !pass) {
                        return {
                            redirectToLoginURL: LoginUrl,
                            message: 'Session has expired. Please login again.'
                        };
                    }
                    log.debug("LoginUrl123userId", userId);
                    var filters = [
                        search.createFilter({
                            name: 'internalid',
                            operator: search.Operator.ANYOF,
                            values: [userId]   // must be an array
                        })
                    ];

                    var columns = [
                        search.createColumn({ name: 'firstname' }),
                        search.createColumn({ name: 'lastname' }),
                        search.createColumn({ name: 'entityid' }),
                        search.createColumn({ name: 'internalid' }),
                        search.createColumn({ name: 'image' }),
                        search.createColumn({ name: 'hiredate' }),
                        search.createColumn({ name: 'department' }),
                        search.createColumn({ name: 'approver' }),
                        search.createColumn({ name: 'subsidiary' }),
                        search.createColumn({ name: 'supervisor' }),
                        search.createColumn({ name: 'title' }),
                        search.createColumn({ name: 'location' }),
                        search.createColumn({ name: 'custentity_pls_country' }),
                        search.createColumn({ name: 'custentity_pls_designation' }),
                        search.createColumn({ name: 'cseg1' }),


                        // Custom fields (will work if present on Employee record)
                        search.createColumn({ name: 'custentity_pls1stlevelleaveapprover' }),
                        search.createColumn({ name: 'custentity_app_password' }),
                        search.createColumn({ name: 'custentity_pls_emp_exp_approve' }),
                        search.createColumn({ name: 'custentity_pls_emp_workcalender' })
                    ];

                    var ugsHhdUser = search.create({
                        type: search.Type.EMPLOYEE,
                        filters: filters,
                        columns: columns
                    }).run().getRange({
                        start: 0,
                        end: 1
                    });

                    log.debug("ugsHhdUser", ugsHhdUser.length)

                    if (ugsHhdUser && ugsHhdUser.length > 0) {

                        var result = ugsHhdUser[0];
                        var fullsubsidiarytext = result.getText('subsidiary');
                        var substext = fullsubsidiarytext.split(':')[1].trim();
                        dataIn.hhdUserName = result.getValue('firstname') + " " + result.getValue('lastname');
                        dataIn.userName = dataIn.hhdUserName;
                        dataIn.joiningDate = result.getValue('hiredate');
                        dataIn.hhdsupervisortext = result.getText('supervisor');
                        dataIn.hhdsupervisorvalue = result.getValue('supervisor');
                        // dataIn.hhdapproverText = result.getText('custentity_pls_emp_exp_approver');
                        dataIn.hhdapproverValue = result.getValue('approver');
                        dataIn.hhJobtypetxt = result.getText('custentity_pls_designation');
                        dataIn.hhdapproverValuesec = result.getValue('custentity_pls_emp_exp_approve');

                        dataIn.hhdempsegment = result.getValue('cseg1');
                        dataIn.imageValue = result.getValue('image');
                        dataIn.hhdName = result.getValue('entityid');
                        dataIn.hhdDepartmentText = result.getText('department');
                        dataIn.hhdDepartmentValue = result.getValue('department');
                        dataIn.hhdSupervisorText = result.getText('supervisor');
                        dataIn.hhdfrstlevel = result.getValue('custentity_pls1stlevelleaveapprover');
                        dataIn.hhdJobtitle = result.getText('title');
                        dataIn.hhdSubsidiaryValue = result.getValue('subsidiary');
                        dataIn.hhdSubsidiaryText = substext;
                        dataIn.hhdlocationText = result.getText('location');
                        dataIn.hhdInternalid = result.getValue('internalid');
                        dataIn.hhdcountry = result.getValue('custentity_pls_country');

                        // dataIn.hhdjobtypetxt = result.getText('custentity_pls_designation');
                        // dataIn.hhdjobtypeval = result.getValue('custentity_pls_designation');
                        dataIn.hhdcalendarid = result.getValue('custentity_pls_emp_workcalender');
                    }
                }
            } catch (e) {

                // Extract line number if available
                var lineNumber =
                    e.lineNumber ||
                    e.line ||
                    (e.stack && e.stack.match(/:(\d+):\d+/) ? e.stack.match(/:(\d+):\d+/)[1] : 'N/A');

                log.error({
                    title: 'Employee Fetch Error',
                    details:
                        'Message: ' + e.message +
                        ' | Line: ' + lineNumber +
                        ' | Stack: ' + (e.stack || 'No stack available')
                });

                return {
                    success: false,
                    message: 'Unexpected error occurred. Please contact administrator.'
                };
            }


            log.debug("okok", JSON.stringify(dataIn));
            try {
                log.debug("command123", command)
                switch (command) {
                    case 'LoadMenues':
                        var result = Leavemanagemt.LoadMenues(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'SavePassword':
                        var result = Leavemanagemt.savePassword(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    // start Leave appliction 
                    case 'LoadLeaveApplList':
                        var result = Leavemanagemt.LoadLeaveApplList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'ViewLeaveApplication':
                        var result = Leavemanagemt.ViewLeaveApplication(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'Updateattendenceinout':
                        var result = Leavemanagemt.Updateattendenceinout(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'UpdateBulkattendance':
                        var result = Leavemanagemt.UpdateBulkattendance(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'PopulateLeaveBal':
                        var result = Leavemanagemt.PopulateLeaveBal(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'ViewEditITdeclarationList':
                        var result = Leavemanagemt.ViewEditITdeclarationList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'DeleteItDeclaration':
                        var result = Leavemanagemt.DeleteItDeclaration(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'Get_Emp_HandBook':
                        var result = Leavemanagemt.Get_Emp_HandBook(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'DownloadIndiaTaxReport':
                        var result = Leavemanagemt.DownloadIndiaTaxReport(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'SaveITdeclaration':
                        var result = Leavemanagemt.SaveITdeclaration(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'DeleteOTrequest':
                        var result = Leavemanagemt.DeleteOTrequest(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'approvesingleOT':
                        var result = Leavemanagemt.approvesingleOT(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'LoadItDclarationList':
                        var result = Leavemanagemt.LoadItDclarationList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;




                    case 'RejectsingleOT':
                        var result = Leavemanagemt.RejectsingleOT(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loadthirdReviewerRatingListbyID':
                        var result = Leavemanagemt.loadthirdReviewerRatingListbyID(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'loadthirdlevelReviewerRatingList':
                        var result = Leavemanagemt.loadthirdlevelReviewerRatingList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'SaveAcknowldgement':
                        var result = Leavemanagemt.SaveAcknowldgement(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loadacknlwdgelistbyid':
                        var result = Leavemanagemt.loadacknlwdgelistbyid(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'LoadClinicListbypannel':
                        var result = Leavemanagemt.LoadClinicListbypannel(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'Save_Second_ReviewerRating':
                        var result = Leavemanagemt.Save_Second_ReviewerRating(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'DeleteLeaveApplication':
                        var result = Leavemanagemt.DeleteLeaveApplication(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'singleupdatecancelot':
                        var result = Leavemanagemt.singleupdatecancelot(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'SaveEmpAcceptResignStatus':
                        var result = Leavemanagemt.SaveEmpAcceptResignStatus(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'SaveEmpRejectStatus':
                        var result = Leavemanagemt.SaveEmpRejectStatus(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'SaveEmpRetainResignStatus':
                        var result = Leavemanagemt.SaveEmpRetainResignStatus(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'LoadPendingReginationEntries':
                        var result = Leavemanagemt.LoadPendingReginationEntries(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'loadManagerRatingListbyID':
                        var result = Leavemanagemt.loadManagerRatingListbyID(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'loadSecondReviewerRatingListbyID':
                        var result = Leavemanagemt.loadSecondReviewerRatingListbyID(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'UpdateBulkExpenseApprove':
                        var result = Leavemanagemt.UpdateBulkExpenseApprove(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'LoadExpenseListApprove':
                        var result = Leavemanagemt.LoadExpenseListApprove(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'LoadExpenseListApproveed':
                        var result = Leavemanagemt.LoadExpenseListApproveed(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'UpdateSingleExpenseReject':
                        var result = Leavemanagemt.UpdateSingleExpenseReject(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'load_second_ReviewerRatingList':
                        var result = Leavemanagemt.load_second_ReviewerRatingList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'Save_first_ManagerRating':
                        var result = Leavemanagemt.Save_first_ManagerRating(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'loadManagerRatingList':
                        var result = Leavemanagemt.loadManagerRatingList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'SaveSubOrdinateOTRequest':
                        var result = Leavemanagemt.SaveSubOrdinateOTRequest(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'subordinateFetchattendancedata':
                        var result = Leavemanagemt.subordinateFetchattendancedata(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'loadOTSubOrdinateList':
                        var result = Leavemanagemt.loadOTSubOrdinateList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'approveTimeBill':
                        var result = Leavemanagemt.approveTimeBill(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'rejectTimeBill':
                        var result = Leavemanagemt.rejectTimeBill(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'getTimesheetDataForApproval':
                        var result = Leavemanagemt.getTimesheetDataForApproval(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'LoadPendingTimesheetList':
                        var result = Leavemanagemt.LoadPendingTimesheetList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'getTaskData':
                        var result = Leavemanagemt.getTaskData(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'dateTimeValidation':
                        var result = Leavemanagemt.dateTimeValidation(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'SaveProject':
                        var result = Leavemanagemt.SaveProject(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'ViewEditTimeSheetlist':
                        var result = Leavemanagemt.ViewEditTimeSheetlist(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'ListEmployeeObjectiveOKR':
                        var result = Leavemanagemt.ListEmployeeObjectiveOKR(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'SaveTrainingRequistion_ven_new':
                        var result = Leavemanagemt.SaveTrainingRequistion_ven_new(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'validationSaveEvaluation':
                        var result = Leavemanagemt.validationSaveEvaluation(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'GettrainingReqDetailsforevaluation':
                        var result = Leavemanagemt.GettrainingReqDetailsforevaluation(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'viewEditTrainigreq_ven_new':
                        var result = Leavemanagemt.viewEditTrainigreq_ven_new(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'updatetrainingreq':
                        var result = Leavemanagemt.updatetrainingreq(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'ViewEditEmployeeOKR':
                        var result = Leavemanagemt.ViewEditEmployeeOKR(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'SaveLeaveApplication':
                        var result = Leavemanagemt.SaveLeaveApplication(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'getothercombineleavetypeid':
                        var result = Leavemanagemt.getothercombineleavetypeid(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'subleavetyperecschecklist':
                        var result = Leavemanagemt.subleavetyperecschecklist(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    // End Leave application

                    case 'DeleteCompOffLeaveApplication':
                        var result = Leavemanagemt.DeleteCompOffLeaveApplication(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'LoadPendingLeaveApplList':
                        var result = Leavemanagemt.LoadPendingLeaveApplList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'ViewEmployeesLeavesfilter':
                        var result = Leavemanagemt.ViewEmployeesLeavesfilter(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'loadMispunchEntries':
                        var result = Leavemanagemt.loadMispunchEntries(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'ViewPendingLeaveApplication':
                        var result = Leavemanagemt.ViewPendingLeaveApplication(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'ApprRejectEmplLoanAppl':
                        var result = Leavemanagemt.ApprRejectEmplLoanAppl(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'ApproverLoadEmplLoanApplList':
                        var result = Leavemanagemt.ApproverLoadEmplLoanApplList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loadSubOrdinateLeaveApplList':
                        var result = Leavemanagemt.loadSubOrdinateLeaveApplList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loadPendingCancelLeaves':
                        var result = Leavemanagemt.loadPendingCancelLeaves(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'Checkclockinentry':
                        var result = Leavemanagemt.Checkclockinentry(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loadAttendanceEntriesList':
                        var result = Leavemanagemt.loadAttendanceEntriesList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'Saveattendaceentry':
                        var result = Leavemanagemt.Saveattendaceentry(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'CheckclockOutEntry':
                        var result = Leavemanagemt.CheckclockOutEntry(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'UpdateSingleLeaveReject':
                        var result = Leavemanagemt.UpdateSingleLeaveReject(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'RejectLeave':
                        var result = Leavemanagemt.RejectLeave(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'loadtrainingrequistionalllsit_vent_new':
                        var result = Leavemanagemt.loadtrainingrequistionalllsit_vent_new(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'loadInterviewFeedbackListByID':
                        var result = Leavemanagemt.loadInterviewFeedbackListByID(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'loadOTList':
                        var result = Leavemanagemt.loadOTList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;




                    case 'ViewOtRequestapprove':
                        var result = Leavemanagemt.ViewOtRequestapprove(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'LoadOTrequestRejected':
                        var result = Leavemanagemt.LoadOTrequestRejected(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'LoadOTrequestapproved':
                        var result = Leavemanagemt.LoadOTrequestapproved(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'LoadOTrequestpendingapprove':
                        var result = Leavemanagemt.LoadOTrequestpendingapprove(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'ViewOtRequest':
                        var result = Leavemanagemt.ViewOtRequest(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'SaveOTRequest':
                        var result = Leavemanagemt.SaveOTRequest(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'Fetchattendancedata':
                        var result = Leavemanagemt.Fetchattendancedata(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loadInterviewFeedbackList':
                        var result = Leavemanagemt.loadInterviewFeedbackList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'ApproveJobvacancybyMD':
                        var result = Leavemanagemt.ApproveJobvacancybyMD(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loadpendingjobvacciencesforapproval':
                        var result = Leavemanagemt.loadpendingjobvacciencesforapproval(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'LoadJobVacanciesAllList':
                        var result = Leavemanagemt.LoadJobVacanciesAllList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loadtrainingrequistionalllsit_vent_new_assign':
                        var result = Leavemanagemt.loadtrainingrequistionalllsit_vent_new_assign(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loadCanceledLeaveApplList':
                        var result = Leavemanagemt.loadCanceledLeaveApplList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'LoadEmployeeList':
                        var result = Leavemanagemt.LoadEmployeeList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'UpdateSingleLeaveApprove':
                        var result = Leavemanagemt.UpdateSingleLeaveApprove(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;




                    case 'loadEmployeeProfile':
                        var result = Leavemanagemt.loadEmployeeProfile(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'ApproveLeave':
                        var result = Leavemanagemt.ApproveLeave(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'loadRejectedLeaveApplList':
                        var result = Leavemanagemt.loadRejectedLeaveApplList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'LoadApprovedLeaveApplList':
                        var result = Leavemanagemt.LoadApprovedLeaveApplList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loadPendingCancelLeaves':
                        var result = Leavemanagemt.loadPendingCancelLeaves(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'ViewCompOFFApplication':
                        var result = Leavemanagemt.ViewCompOFFApplication(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'LoadCompOffApplList':
                        var result = Leavemanagemt.LoadCompOffApplList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'LoadTimesheetList':
                        var result = Leavemanagemt.LoadTimesheetList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'SaveCompOffLeaveApplication':
                        var result = Leavemanagemt.SaveCompOffLeaveApplication(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'SaveEmpResignformentry':
                        var result = Leavemanagemt.SaveEmpResignformentry(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'SaveSelf_Rating':
                        var result = Leavemanagemt.SaveSelf_Rating(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'ViewEditEmpResignationlist':
                        var result = Leavemanagemt.ViewEditEmpResignationlist(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'RejectCompOff':
                        var result = Leavemanagemt.RejectCompOff(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'ViewEditEmployeeLoan':
                        var result = Leavemanagemt.ViewEditEmployeeLoan(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'SaveEmployeeLoanApplication':
                        var result = Leavemanagemt.SaveEmployeeLoanApplication(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'ApproveCompOff':
                        var result = Leavemanagemt.ApproveCompOff(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'LoadEmployeeLoanApplicationList':
                        var result = Leavemanagemt.LoadEmployeeLoanApplicationList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'validateResignDate':
                        var result = Leavemanagemt.validateResignDate(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'SaveInterviewFeedback':
                        var result = Leavemanagemt.SaveInterviewFeedback(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'Deleteregentry':
                        var result = Leavemanagemt.Deleteregentry(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'submit_resignation':
                        var result = Leavemanagemt.submit_resignation(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'LoadIncomeTaxList':
                        var result = Leavemanagemt.LoadIncomeTaxList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'LoadHolidayList':
                        var result = Leavemanagemt.LoadHolidayList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'loadAttendanceList':
                        var result = Leavemanagemt.loadAttendanceList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'loadattendancesummary':
                        var result = Leavemanagemt.loadattendancesummary(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'LoadApprovedCompOffList':
                        var result = Leavemanagemt.LoadApprovedCompOffList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'LoadRejectedCompOffList':
                        var result = Leavemanagemt.LoadRejectedCompOffList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'LoadPendingCompOffApplList':
                        var result = Leavemanagemt.LoadPendingCompOffApplList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'loaddesc':
                        var result = Leavemanagemt.loaddesc(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loaddescforjobtitle':
                        var result = Leavemanagemt.loaddescforjobtitle(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'LoadJobVacanciesAllListByID':
                        var result = Leavemanagemt.LoadJobVacanciesAllListByID(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'SaveJobVacancies':
                        var result = Leavemanagemt.SaveJobVacancies(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'ApproveSingleCancelLeave':
                        var result = Leavemanagemt.ApproveSingleCancelLeave(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'Save_thirdReviewerRating':
                        var result = Leavemanagemt.Save_thirdReviewerRating(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'RejectSingleCancelLeave':
                        var result = Leavemanagemt.RejectSingleCancelLeave(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;




                    case 'LoadExpenseList':
                        var result = Leavemanagemt.LoadExpenseList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'ViewExpenses':
                        var result = Leavemanagemt.ViewExpenses(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;




                    case 'InsertExpense':
                        var result = Leavemanagemt.InsertExpense(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'loadPendingExpenseList':
                        var result = Leavemanagemt.loadPendingExpenseList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'loadPendingtrainingrequistionalllsit_ven_new':
                        var result = Leavemanagemt.loadPendingtrainingrequistionalllsit_ven_new(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'validationSaveEvaluationdep':
                        var result = Leavemanagemt.validationSaveEvaluationdep(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'Viewallocation':
                        var result = Leavemanagemt.Viewallocation(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'empevaluationrecview':
                        var result = Leavemanagemt.empevaluationrecview(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'EvaluationSubmitBySupervisor':
                        var result = Leavemanagemt.EvaluationSubmitBySupervisor(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'SaveAllocationrec':
                        var result = Leavemanagemt.SaveAllocationrec(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'LoadAllocationList':
                        var result = Leavemanagemt.LoadAllocationList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'validationApprove':
                        var result = Leavemanagemt.validationApprove(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'validationReject':
                        var result = Leavemanagemt.validationReject(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'viewEditTrainigreqforAproval_ven_new':
                        var result = Leavemanagemt.viewEditTrainigreqforAproval_ven_new(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loadPendingtrainingrequistionalllsit_ven_new_approved':
                        var result = Leavemanagemt.loadPendingtrainingrequistionalllsit_ven_new_approved(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loadPendingtrainingrequistionalllsit_ven_new_rejected':
                        var result = Leavemanagemt.loadPendingtrainingrequistionalllsit_ven_new_rejected(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loadApproveExpenseList':
                        var result = Leavemanagemt.loadApproveExpenseList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'LoadPendingListEmpWise':
                        var result = Leavemanagemt.LoadPendingListEmpWise(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'LoadApproveListEmpWise':
                        var result = Leavemanagemt.LoadApproveListEmpWise(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'LoadRejectedListEmpWise':
                        var result = Leavemanagemt.LoadRejectedListEmpWise(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'loadLeaveBalances':
                        var result = Leavemanagemt.loadLeaveBalances(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loadRejectExpenseList':
                        var result = Leavemanagemt.loadRejectExpenseList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;




                    case 'ViewExpensesForPending':
                        var result = Leavemanagemt.ViewExpensesForPending(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'approveBulkattendanceVerify':
                        var result = Leavemanagemt.approveBulkattendanceVerify(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'loadAttendanceEntriesListforApprove':
                        var result = Leavemanagemt.loadAttendanceEntriesListforApprove(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'getattendanceentrisforview':
                        var result = Leavemanagemt.getattendanceentrisforview(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loadAttendanceEntriesListView':
                        var result = Leavemanagemt.loadAttendanceEntriesListView(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'UpdateExpenseApprove':
                        var result = Leavemanagemt.UpdateExpenseApprove(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'UpdateExpenseReject':
                        var result = Leavemanagemt.UpdateExpenseReject(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'loadCalenderList':
                        var result = Leavemanagemt.loadCalenderList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'UpdateSingleExpenseApprove':
                        var result = Leavemanagemt.UpdateSingleExpenseApprove(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'loadattendanceentrylist':
                        var result = Leavemanagemt.loadattendanceentrylist(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'populatedLeaveTypes':
                        var result = Leavemanagemt.populatedLeaveTypes(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'ApproveRejctEmppunchentry_AttendenceSwipe':
                        var result = Leavemanagemt.ApproveRejctEmppunchentry_AttendenceSwipe(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'Savemisspunchentry':
                        var result = Leavemanagemt.Savemisspunchentry(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'DeleteAttendenceSwipeEntry':
                        var result = Leavemanagemt.DeleteAttendenceSwipeEntry(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'ViewEditAttendenceSwipeEntryList':
                        var result = Leavemanagemt.ViewEditAttendenceSwipeEntryList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loadApprovedlList_Msp_AttendenceSwipe':
                        var result = Leavemanagemt.loadApprovedlList_Msp_AttendenceSwipe(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'loadRejectedAttendenceSwipeMsp':
                        var result = Leavemanagemt.loadRejectedAttendenceSwipeMsp(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loadPendingAttendanceEntriesList':
                        var result = Leavemanagemt.loadPendingAttendanceEntriesList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'vieweditselfkralist':
                        var result = Leavemanagemt.vieweditselfkralist(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loadselfratinglist':
                        var result = Leavemanagemt.loadselfratinglist(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'savegoals':
                        var result = Leavemanagemt.savegoals(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'vieweditsetgoallist':
                        var result = Leavemanagemt.vieweditsetgoallist(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loadsetgoallist':
                        var result = Leavemanagemt.loadsetgoallist(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'UpdateSingleExpenseReject':
                        var result = Leavemanagemt.UpdateSingleExpenseReject(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'LoadDashboardHomeList':
                        var result = Leavemanagemt.LoadDashboardHomeList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'loadDepartmentHODOKRList':
                        var result = Leavemanagemt.loadDepartmentHODOKRList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loadEmployeeOKRList':
                        var result = Leavemanagemt.loadEmployeeOKRList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'loadEmpFeedbackList':
                        var result = Leavemanagemt.loadEmpFeedbackList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'loadacknowldgelist':
                        var result = Leavemanagemt.loadacknowldgelist(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'ViewEmployeesLeaves':
                        var result = Leavemanagemt.ViewEmployeesLeaves(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'DeleteExpense'://CR 24-02-2025
                        var result = Leavemanagemt.DeleteExpense(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'Getsubjectlist_ven_newbytrainingid':
                        var result = Leavemanagemt.Getsubjectlist_ven_newbytrainingid(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'Gettopiclist_ven_newbysubjectid':
                        var result = Leavemanagemt.Gettopiclist_ven_newbysubjectid(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;



                    case 'Loaddepartmenwiseemployee':
                        var result = Leavemanagemt.Loaddepartmenwiseemployee(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;


                    case 'Getfromdatelist_ven_newbytopicid':
                        var result = Leavemanagemt.Getfromdatelist_ven_newbytopicid(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'Loaddepartmenwiseemployee':
                        var result = Leavemanagemt.Loaddepartmenwiseemployee(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'getattendanceentrisforupdate':
                        var result = Leavemanagemt.getattendanceentrisforupdate(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'UploadProfilePic':
                        var result = Leavemanagemt.UploadProfilePic(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'UpdateEmployeeProfile':
                        var result = Leavemanagemt.UpdateEmployeeProfile(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'getattendanceentrisforupdateforApprove':
                        var result = Leavemanagemt.getattendanceentrisforupdateforApprove(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'Employeeslistloadfordutyroster':
                        var result = Leavemanagemt.Employeeslistloadfordutyroster(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'getdutyrosterfilterdata':
                        var result = Leavemanagemt.getdutyrosterfilterdata(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'savedutyroster2':
                        var result = Leavemanagemt.savedutyroster2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'getdutyrosterfilterdataforupdate':
                        var result = Leavemanagemt.getdutyrosterfilterdataforupdate(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'UpdateRoster':
                        var result = Leavemanagemt.UpdateRoster(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'Deletescheduledrosterrecfromupdateform':
                        var result = Leavemanagemt.Deletescheduledrosterrecfromupdateform(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'loadCalenderListduty':
                        var result = Leavemanagemt.loadCalenderListduty(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'LoadLeaveApplListpayslip':
                        var result = Leavemanagemt.LoadLeaveApplListpayslip(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'GetPaySlip':
                        var result = Leavemanagemt.GetPaySlip(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'GetPaymonthList':
                        var result = Leavemanagemt.GetPaymonthList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'loadEmployeeChangeRequestEntry':
                        var result = Leavemanagemt.loadEmployeeChangeRequestEntry(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'ViewEmployeeChangeRequest':
                        var result = Leavemanagemt.ViewEmployeeChangeRequest(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'SaveEmpchangeRequest':
                        var result = Leavemanagemt.SaveEmpchangeRequest(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'load_ot_v2':
                        var result = Leavemanagemt.load_ot_v2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'Fetchattendancedata_ot_v2':
                        var result = Leavemanagemt.Fetchattendancedata_ot_v2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'SaveOTRequest_V2':
                        var result = Leavemanagemt.SaveOTRequest_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'ViewOtRequest_v2':
                        var result = Leavemanagemt.ViewOtRequest_v2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'DeleteOTrequest_V2':
                        var result = Leavemanagemt.DeleteOTrequest_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'LoadOTrequest_pending_approve_reject_V2':
                        var result = Leavemanagemt.LoadOTrequest_pending_approve_reject_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'approvesingleOT_V2':
                        var result = Leavemanagemt.approvesingleOT_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'UpdateMultipleOTApprove_V2':
                        var result = Leavemanagemt.UpdateMultipleOTApprove_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'UpdateMultipleOTReject_v2':
                        var result = Leavemanagemt.UpdateMultipleOTReject_v2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'LoadTimesheetList_V2':
                        var result = Leavemanagemt.LoadTimesheetList_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    case 'getshiftdetails':
                        var result = Leavemanagemt.getshiftdetails(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'SaveProject_EssV2':
                        var result = Leavemanagemt.SaveProject_EssV2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'ViewEditTimeSheetlist_V2':
                        var result = Leavemanagemt.ViewEditTimeSheetlist_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'DeleteTimesheet_V2':
                        var result = Leavemanagemt.DeleteTimesheet_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'LoadPendingTimesheetList_V2':
                        var result = Leavemanagemt.LoadPendingTimesheetList_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'LoadApproveTimesheetList_V2':
                        var result = Leavemanagemt.LoadApproveTimesheetList_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'LoadRejectTimesheetList_V2':
                        var result = Leavemanagemt.LoadRejectTimesheetList_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'singleapproveTimeBill_V2':
                        var result = Leavemanagemt.singleapproveTimeBill_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'singlerejectTimeBill_V2':
                        var result = Leavemanagemt.singlerejectTimeBill_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'bulkapproveTimeBill_V2':
                        var result = Leavemanagemt.bulkapproveTimeBill_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'bulkRejectTimeBill_V2':
                        var result = Leavemanagemt.bulkRejectTimeBill_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'LoadLeaveApplListpayslip_v2':
                        var result = Leavemanagemt.LoadLeaveApplListpayslip_v2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'loadSubOrdinatepayslip_V2':
                        var result = Leavemanagemt.loadSubOrdinatepayslip_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'LoadEmployeeLoanApplicationList_V2':
                        var result = Leavemanagemt.LoadEmployeeLoanApplicationList_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'SaveEmployeeLoanApplication_V2':
                        var result = Leavemanagemt.SaveEmployeeLoanApplication_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'ApproverLoadEmplLoanApplList_V2':
                        var result = Leavemanagemt.ApproverLoadEmplLoanApplList_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'BulkApprRejectEmplLoanAppl_V2':
                        var result = Leavemanagemt.BulkApprRejectEmplLoanAppl_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'EmployeeLoanEMISchedule_V2':
                        var result = Leavemanagemt.EmployeeLoanEMISchedule_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'loadEmployeeChangeRequestEntry_V2':
                        var result = Leavemanagemt.loadEmployeeChangeRequestEntry_V2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'LoadDashboardHomeList_v2':
                        var result = Leavemanagemt.LoadDashboardHomeList_v2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'loadLeaveBalances_v2':
                        var result = Leavemanagemt.loadLeaveBalances_v2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'LoadLeavesontoday':
                        var result = Leavemanagemt.LoadLeavesontoday(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'Loadbdaysontoday':
                        var result = Leavemanagemt.Loadbdaysontoday(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'LoadAnnouncements':
                        var result = Leavemanagemt.LoadAnnouncements(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'LoadAllAnnouncements':
                        var result = Leavemanagemt.LoadAllAnnouncements(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'loadorganizationalchart':
                        var result = Leavemanagemt.loadorganizationalchart(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'loadEmployeeLetters':
                        var result = Leavemanagemt.loadEmployeeLetters(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'loadcalendar_dash_UI':
                        var result = Leavemanagemt.loadcalendar_dash_UI(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'UserPunchout':
                        var result = Leavemanagemt.UserPunchout(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'Checkclockinentry_v2':
                        var result = Leavemanagemt.Checkclockinentry_v2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'Saveattendaceentry_v2':
                        var result = Leavemanagemt.Saveattendaceentry_v2(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'Save_Cancel_LeaveApplication':
                        var result = Leavemanagemt.Save_Cancel_LeaveApplication(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'BulkRejectCompoff':
                        var result = Leavemanagemt.BulkRejectCompoff(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'loadSupervisorSubordinatesDutyList':
                        var result = Leavemanagemt.loadSupervisorSubordinatesDutyList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'bulkDeleteRoster':
                        var result = Leavemanagemt.bulkDeleteRoster(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'checkIfSupervisor':
                        var result = Leavemanagemt.checkIfSupervisor(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'BulkApproveCompoff':
                        var result = Leavemanagemt.BulkApproveCompoff(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'ApproveResignation':
                        var result = Leavemanagemt.ApproveResignation(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'RejectResignation':
                        var result = Leavemanagemt.RejectResignation(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'UpdateBulkResignationApprove':
                        var result = Leavemanagemt.UpdateBulkResignationApprove(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'UpdateBulkResignationReject':
                        var result = Leavemanagemt.UpdateBulkResignationReject(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'LoadmyAttendance_empBase_misspunch_req_list':
                        var result = Leavemanagemt.LoadmyAttendance_empBase_misspunch_req_list(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'Fetch_Emp_Mp_data':
                        var result = Leavemanagemt.Fetch_Emp_Mp_data(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'submit_missedpunch_entry':
                        var result = Leavemanagemt.submit_missedpunch_entry(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'loadAttendanceList_of_subordinates':
                        var result = Leavemanagemt.loadAttendanceList_of_subordinates(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'Load_emp_misspunch_req_list':
                        var result = Leavemanagemt.Load_emp_misspunch_req_list(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'bulk_mp_approve':
                        var result = Leavemanagemt.bulk_mp_approve(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;
                    case 'bulk_mp_reject':
                        var result = Leavemanagemt.bulk_mp_reject(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                        // Creating New load Credit Card Expense List - 27-03-2025
                        case 'loadCreditCardExpenseList':
                        var result = Leavemanagemt.loadCreditCardExpenseList(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                        case 'ViewCreditCardExpenses':
                        var result = Leavemanagemt.ViewCreditCardExpenses(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                        case 'InsertCreditCardExpense':
                        var result = Leavemanagemt.InsertCreditCardExpense(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                        case 'LoadCreditCardExpenseListApprove':
                        var result = Leavemanagemt.LoadCreditCardExpenseListApprove(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                        case 'ViewCreditCardExpensesDetails':
                        var result = Leavemanagemt.ViewCreditCardExpensesDetails(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                        case 'UpdateSingleCreditCardExpenseApprove':
                        var result = Leavemanagemt.UpdateSingleCreditCardExpenseApprove(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                        case 'UpdateSingleCreditCardExpenseReject':
                        var result = Leavemanagemt.UpdateSingleCreditCardExpenseReject(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                        case 'UpdateBulkCreditCardExpenseApprove':
                        var result = Leavemanagemt.UpdateBulkCreditCardExpenseApprove(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                        case 'UpdateBulkCreditCardExpenseReject':
                        var result = Leavemanagemt.UpdateBulkCreditCardExpenseReject(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                        case 'loadCredirCardDepartment':
                        var result = Leavemanagemt.loadCredirCardDepartment(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                        case 'ListofCategoryByExpenseType':
                        var result = Leavemanagemt.ListofCategoryByExpenseType(dataIn);
                        if (result) {
                            return new benchmark.objSuccess(result);
                        }
                        break;

                    default:
                        return { error: 'Missing command: ' + command };
                }
            } catch (err) {
                log.debug('switch catch', err);
                if (err.details) {
                    return new benchmark.rfobjError(err.details);
                } else if (err.code) {
                    return new benchmark.rfobjError(err.code);
                } else if (err.message) {
                    return new benchmark.rfobjError(err.message);
                }
                return new benchmark.rfobjError(err);
            }
        }


        // Function to get logo according to subsidiary or company
        function FunLogoUrl(SubsidiaryValue, SysUrl, formlogoID) {
            var LogoUrl = "#";
            var subsidiaryLoad = record.load({
                type: record.Type.SUBSIDIARY,
                id: SubsidiaryValue
            });
            var SubformlogoID = subsidiaryLoad.getValue('logo');

            if (Leavemanagemt.nullCheck(SubformlogoID)) {
                var SubObj = file.load(SubformlogoID);
                LogoUrl = SysUrl + SubObj.url;
            } else {
                if (Leavemanagemt.nullCheck(formlogoID)) {
                    var Obj = file.load(formlogoID);
                    LogoUrl = SysUrl + Obj.url;
                }
            }
            return LogoUrl;
        }

        // Function to get dashboard internal id after login
        function searchDashboardURL(passbyempcheck, checknintydays, internalid) {
            var isPast90Days = false; // Use boolean instead of string
            var menufile; // Declare menufile

            if (Leavemanagemt.nullCheck(checknintydays)) {
                var d1 = moment(checknintydays);
                var expdate = d1.add(90, 'days');
                log.debug("checkexp", expdate)
                var resetDate = new Date();
                resetDate.setDate(resetDate.getDate());
                var d2 = resetDate.toString();
                d2 = moment(d2);
                log.debug("checkexpd2", d2)
                var isPast90Days = d2.isAfter(expdate);
                log.debug("isPast90Days", isPast90Days)
                if (isPast90Days === true) {
                    record.submitFields({
                        type: record.Type.EMPLOYEE,
                        id: internalid,
                        values: {
                            'custentity_pass_expired_90_days': true,
                            'custentity_reset_date_time': '',
                            'custentity_pass_createdby_emp': false
                        }
                    });
                }
            }

            if (passbyempcheck === false) {
                if (isPast90Days === true) {
                    // Use menufile variable here
                    var mfiles = searchFileByName(menufile);
                    return mfiles;
                } else {
                    //menufile = "Password Rest V2"; // Assign string to menufile
                    // var mfiles = searchFileByName(menufile);
                    return 401172;
                }
            } else {
                // menufile = "EmpDashBoardV2.html"; // Assign string to menufile
                // var mfiles = searchFileByName(menufile);
                return 401289;
            }
        }

        function searchFileByName(fileName) {
            var fileSearchObj = search.create({
                type: "file",
                filters: [
                    ["name", "is", fileName]
                ],
                columns: [
                    search.createColumn({ name: "name", label: "Name" }),
                    search.createColumn({ name: "internalid", label: "Internal ID" })
                ]
            });

            // Get the count of search results
            var searchResultCount = fileSearchObj.runPaged().count;
            log.debug("File search result count for " + fileName, searchResultCount);

            var internalId; // Initialize internalId

            // Process each result
            fileSearchObj.run().each(function (result) {
                var name = result.getValue({ name: "name" });
                internalId = result.getValue({ name: "internalid" }); // Store the internal ID
                log.debug("File Name: " + name + ", Internal ID: " + internalId);
                // Return true to continue iterating through results
                return true;
            });

            // Optionally return the count or any other relevant data
            return internalId; // Return internalId (could be undefined if no results)
        }
        // Function to get .js file for Data Exchange With Netsuite

        function GetExchngneturl(formsurl) {
            var JsName = 'Nusmart_ESS20_Lib_Ns_Connection.js';
            var filter = [search.createFilter({
                name: 'name',
                operator: search.Operator.IS,
                values: JsName
            })];

            var searchResult = search.create({
                type: 'file',
                filters: filter,
                columns: ['internalid']
            }).run().getRange({ start: 0, end: 1 });

            if (searchResult.length > 0) {
                var imageIntId = searchResult[0].getValue('internalid');
                var FileObj = file.load(imageIntId);
                return formsurl + FileObj.url; // return the file's direct URL
            }
            return "";
        }


        // Function to search for Default User Profile image
        function searchDefualtUserProfile() {
            var filters = [search.createFilter({
                name: 'name',
                operator: search.Operator.IS,
                values: 'DefualtUserProfile.png'
            })];

            var searchResult = search.create({
                type: 'file',
                filters: filters,
                columns: ['internalid']
            }).run().getRange({ start: 0, end: 1 });

            return searchResult.length > 0 ? searchResult[0].getValue('internalid') : null;
        }


        // Function to generate random password
        function GeneratePassword(length, includeUpperCase, includeNumbers, includeSpecialChars, includelowerCase) {
            var result = '';
            var characters = '';

            var lowerCaseChars = 'abcdefghijklmnopqrstuvwxyz';
            var upperCaseChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
            var numberChars = '0123456789';
            var specialChars = '!@#$%^&*()_-+=<>?';

            if (includeUpperCase) {
                characters += upperCaseChars;
            }
            if (includelowerCase) {
                characters += lowerCaseChars;
            }
            if (includeNumbers) {
                characters += numberChars;
            }
            if (includeSpecialChars) {
                characters += specialChars;
            }

            var charactersLength = characters.length;

            for (var i = 0; i < length; i++) {
                result += characters.charAt(Math.floor(Math.random() * charactersLength));
            }
            return result;
        }

        // Function to check time difference
        function isTimeDifferenceMoreThan5Minutes(timestamp1, timestamp2) {
            var moment1 = moment(timestamp1, "x");
            var moment2 = moment(timestamp2, "x");
            var difference = moment.duration(moment2.diff(moment1));
            return difference.asMinutes() >= 30;
        }

        return {
            post: postRESTlet
        };
    });