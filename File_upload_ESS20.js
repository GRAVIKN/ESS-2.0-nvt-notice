/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 */
define([
    'N/log',
    'N/file',
    'N/record',
    'N/search',
    'N/runtime',
    'N/error'
], function (log, file, record, search, runtime, error) {

    function onRequest(context) {
        try {
            log.debug('Request Method', context.request.method);

            if (context.request.method !== 'POST') {
                context.response.write(JSON.stringify({
                    errorCode: "02",
                    errorMsg: "POST method required"
                }));
                return;
            }

            var uploadedFile = context.request.files.uploadFile;
            var flag = context.request.parameters.flag;
            var empId = context.request.parameters.id;

            if (!uploadedFile) {
                throw error.create({
                    name: 'NO_FILE',
                    message: 'No file received in request'
                });
            }

            log.debug('Flag', flag);
            log.debug('Employee ID', empId);

            /* ===== Employee logout flag ===== */
            if (flag === 'lg' && empId) {
                record.submitFields({
                    type: record.Type.EMPLOYEE,
                    id: empId,
                    values: {
                        custentity_validatedevise: ''
                    }
                });

                context.response.write(JSON.stringify({
                    errorCode: "00",
                    data: true
                }));
                return;
            }

            /* ===== Company Id ===== */
            var companyId = '3579395_SB1';
            log.debug('Company ID', companyId);

            /* ===== Resolve Folder ===== */
            var folderId = searchImageFolder(companyId, flag);

            if (!folderId) {
                throw error.create({
                    name: 'FOLDER_NOT_FOUND',
                    message: 'Folder not configured for flag: ' + flag
                });
            }

            log.debug('Resolved Folder ID', folderId);

            /* ===== File Properties ===== */
            var fileType = uploadedFile.fileType;
            var fileName = uploadedFile.name;

            if (fileType === file.Type.MISC_BLOB) {
                fileType = file.Type.PDF;
            }

            var timestamp = new Date().getTime();

            /* ===== Create & Save File ===== */
            var fileObj = file.create({
                name: timestamp + "$$$" + fileName,
                fileType: fileType,
                contents: uploadedFile.getContents(),
                folder: folderId,
                isOnline: true
            });

            var fileId = fileObj.save();
            log.debug('Saved File ID', fileId);

            /* ===== Get File URL ===== */
            var fileInfo = getFileURL(fileId);

            context.response.write(JSON.stringify({
                errorCode: "00",
                data: true,
                fileId: fileId,
                fileName: fileInfo.fileName,
                fileUrl: fileInfo.fileUrl
            }));

        } catch (err) {
            log.error('Suitelet Error', err);

            context.response.write(JSON.stringify({
                errorCode: "99",
                errorMsg: err.message || err
            }));
        }
    }

    /* ================= FOLDER SEARCH ================= */

    function searchImageFolder(companyId, flag) {
        var result = search.create({
            type: 'customrecord_lms_customer_master',
            filters: [
                ['custrecord_account_id', 'is', companyId]
            ],
            columns: [
                'custrecord_pls_leave_file',
                'custrecord_pls_expense_file'
            ]
        }).run().getRange({ start: 0, end: 1 });

        if (!result || result.length === 0) {
            return null;
        }

        if (flag === 'Cleave') {
            return result[0].getValue('custrecord_pls_leave_file');
        }

        if (flag === 'ESSEXPENCE') {
            return 176527;//result[0].getValue('custrecord_pls_expense_file');
        }

        /* Default folder */
        return 175719;
    }

    /* ================= FILE URL ================= */

    function getFileURL(fileId) {
        var fileRec = file.load({ id: fileId });

        return {
            fileName: fileRec.name,
            fileUrl: fileRec.url
        };
    }

    return {
        onRequest: onRequest
    };
});
