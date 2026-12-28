package authz.user

allow if {
    input.cloudbase.resource_type == "functions"
    input.subject.auth_type == "anon"
    input.request.path == "/v1/functions/yj-web"
    input.request.method == "POST"
    input.request.query.webfn == "true"
}
