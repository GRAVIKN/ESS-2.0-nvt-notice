var data = {
    "success": [{
        "message": "Leave Application " + message + " Successfully."
    }],
    "failed": []
};

if (recordId) {
    return { success: true, data: data };
} else {
    throw new Error('Fail To Save Leave Application.');
}
} catch (ex) {
log.debug("In Add Leave Application Exception", "In Add Leave Application Exception - " + ex.message);
var data = {
    "failed": [{
        "message": ex.message
    }]
};
return { success: false, data: data };
}
}

 dataIn['hhdDepartmentText'] = ugsHhdUser[0].getText('department');
 
  var urlRecs = expfunctions.GetFolderID(dataIn.companyid); // Get folder ID for set attachment
                var urlss = urlRecs[0].custrecord_pls_file_upload_url_for_exp;
               
                var expFolderId = urlRecs[0].custrecord_pls_expense_file;
             
                var employeeRec = search.lookupFields({
                    type: 'employee',
                    id: dataIn.userId,
                    columns: ['custentity_pls_noticeperiod', 'custentity_pls_empjobclassified']
                });
                var noticePeriod = employeeRec.custentity_pls_noticeperiod;
                var designationName = employeeRec.custentity_pls_empjobclassified;
							
							
							   var dateObj = format.parse({
                    value: format.format({
                        value: recdata.applyDate,
                        type: format.Type.DATE
                    }),
                    type: format.Type.DATE
                });
				
				
				loadEmployeeSupList.employeeSupList
				var loadEmployeeSupList = expfunctions.loadEmployeeSuperviserList(dataIn);

This is netsuite suitescript 1.0 version library file convert into 2.0 version library file