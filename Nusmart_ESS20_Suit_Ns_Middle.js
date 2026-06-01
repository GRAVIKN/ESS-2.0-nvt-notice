/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([
    'N/https',
    'N/url',
    'N/log',
    'N/runtime',
    'N/cache',
    'N/search',
    './oauthESS20.js',
    './cryptoESS20.js'
], function (
    https,
    url,
    log,
    runtime,
    cache,
    search,
    oauthtwo,
    cryptotwo
) {

    var SCRIPT_NAME = "ESS_SUITELET";
    var DEBUG = true;

    function logThis(title, details) {
        if (DEBUG) {
            log.audit({
                title: SCRIPT_NAME + " - " + title,
                details: details
            });
        }
    }

    function logError(title, details) {
        log.error({
            title: SCRIPT_NAME + " - " + title,
            details: details
        });
    }


    function trackRequestCount() {

        try {

            var requestCache = cache.getCache({
                name: 'suitelet_request_counter',
                scope: cache.Scope.PUBLIC
            });

            var count = requestCache.get({
                key: 'request_count',
                loader: function () {
                    return 0;
                }
            });

            count = parseInt(count || 0) + 1;

            requestCache.put({
                key: 'request_count',
                value: count,
                ttl: 3600
            });

            if (count > 500) {
                logThis("HIGH REQUEST VOLUME", "Requests exceeded 500/hour");
            }

        } catch (e) {
            logError("Request Tracking Error", e);
        }
    }


    function getAuthenticationCached(companyid) {

        try {

            var authCache = cache.getCache({
                name: 'oauth_credentials_cache',
                scope: cache.Scope.PUBLIC
            });

            return JSON.parse(authCache.get({
                key: companyid,
                loader: function () {

                    var authSearch = search.create({
                        type: 'customrecord_lms_customer_master',
                        filters: [
                            ["custrecord_account_id", "is", companyid],
                            "AND",
                            ["isinactive", "is", "F"]
                        ],
                        columns: [
                            'custrecord_consumer_key',
                            'custrecord_consumer_secret',
                            'custrecord_token_key',
                            'custrecord_token_secret'
                        ]
                    }).run().getRange({ start: 0, end: 1 });

                    if (!authSearch || !authSearch.length)
                        return null;

                    var result = {
                        custrecord_consumer_key: authSearch[0].getValue('custrecord_consumer_key'),
                        custrecord_consumer_secret: authSearch[0].getValue('custrecord_consumer_secret'),
                        custrecord_token_key: authSearch[0].getValue('custrecord_token_key'),
                        custrecord_token_secret: authSearch[0].getValue('custrecord_token_secret')
                    };

                    return JSON.stringify(result);
                }
            }));

        } catch (e) {
            logError("Auth Cache Error", e);
            return null;
        }
    }


    async function onRequest(context) {

        var runtimeObj = runtime.getCurrentScript();

        logThis("START Request", "Remaining Usage: " + runtimeObj.getRemainingUsage());

        try {

            trackRequestCount();

            if (context.request.method === "GET") {
                context.response.write("Requests started");
                return;
            }

            if (runtimeObj.getRemainingUsage() < 300) {
                logThis("LOW GOVERNANCE WARNING", runtimeObj.getRemainingUsage());
            }

            var companyid = "3579395_SB1";

            if (!companyid)
                throw new Error("Company ID not found.");


            var credentials = getAuthenticationCached(companyid);

            if (!credentials)
                throw new Error("Authentication record not found.");


            var requestBody;

            try {
                requestBody = context.request.body;
                JSON.parse(requestBody);
            } catch (e) {
                throw new Error("Invalid JSON body.");
            }


            var deployments = [
                "customdeploy_nusmart_ess20_rest_command",
                "customdeploy_nusmart_ess20_second",
                "customdeploy_rest_comm_third",
                "customdeploy_rest_comm_forth"
            ];


            var oauth = oauthtwo.OAuth({
                consumer: {
                    key: credentials.custrecord_consumer_key,
                    secret: credentials.custrecord_consumer_secret
                },
                signature_method: "HMAC-SHA256",
                hash_function: function (base_string, key) {
                    return cryptotwo.CryptoJS
                        .HmacSHA256(base_string, key)
                        .toString(cryptotwo.CryptoJS.enc.Base64);
                },
                nonce_length: 6,
                realm: companyid
            });

            var token = {
                key: credentials.custrecord_token_key,
                secret: credentials.custrecord_token_secret
            };

            var response = null;


            for (var i = 0; i < deployments.length; i++) {

                try {

                    var restUrl = url.resolveScript({
                        scriptId: "customscript_nusmart_ess20_rest_command",
                        deploymentId: deployments[i],
                        returnExternalUrl: true
                    });

                    var request_data = {
                        url: restUrl,
                        method: "POST",
                        data: requestBody,
                        includeBodyHash: true
                    };

                    var authHeader = oauth.toHeader(
                        oauth.authorize(request_data, token)
                    );

                    var headers = {
                        "Authorization": authHeader.Authorization,
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    };

                    logThis("Trying Deployment", deployments[i]);

                    response = https.post({
                        url: restUrl,
                        body: requestBody,
                        headers: headers
                    });

                    logThis(
                        "Response Code (" + deployments[i] + ")",
                        response.code
                    );

                    if (response.code === 200)
                        break;

                    if (response.code === 429 || response.code === 503) {
                        logThis("Deployment Busy - Trying Next", deployments[i]);
                        continue;
                    }

                } catch (e) {

                    if (e.name === "SSS_REQUEST_LIMIT_EXCEEDED") {
                        logThis("Concurrency Exception - Trying Next", deployments[i]);
                        continue;
                    }

                    logError("Unexpected REST Error", e);
                    continue;
                }
            }

            if (!response || response.code !== 200)
                throw new Error("Server Busy please wait.");


            logThis("END Request", "Remaining Usage: " + runtimeObj.getRemainingUsage());

            context.response.write(response.body || "{}");

        } catch (ex) {

            logError("Suitelet Error", ex);

            context.response.write(JSON.stringify({
                success: false,
                error: ex.name || "ERROR",
                message: ex.message ||
                    "Server Busy please wait."
            }));
        }
    }

    return {
        onRequest: onRequest
    };

});