/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 */
define(['N/log', 'N/file', 'N/https'], function(log, file, https) {

    function onRequest(context) {
        if (context.request.method === 'GET') { // main if start
            log.debug('enter:', 'enter');
            var fileId = context.request.parameters.file; // get html page fileid
            log.debug('fileId:', fileId);
            var forgotPassword = context.request.parameters.custscript_forgot_password; // get parameter of forgot password page

            if (forgotPassword !== true) { // if login successful
                if (fileId) {
                    var htmlFile = file.load({ id: fileId });
                    context.response.write(htmlFile.getContents());
                }
            }
        }
    }

    return {
        onRequest: onRequest
    };

});