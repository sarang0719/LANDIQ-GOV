"""Create a private realm import for a fresh local instance. Read secrets from local state."""
import json
import pathlib
import sys

def make_realm(credentials):
    def account(name, role):
        return dict(username=name,firstName=role.title(),lastName="Demo",email=name+"@example.invalid",
                    enabled=True,emailVerified=True,realmRoles=[role],requiredActions=["CONFIGURE_TOTP"],
                    credentials=[dict(type="password",value=credentials[name],temporary=False)])
    roles=["citizen","officer"]
    users=[account(n,r) for n,r in [("citizen","citizen"),("officer","officer"),("test-citizen","citizen"),("test-officer","officer")]]
    client=dict(clientId="landiq-workspace",protocol="openid-connect",publicClient=False,
                secret=credentials["client"],standardFlowEnabled=True,directAccessGrantsEnabled=False,
                serviceAccountsEnabled=False,redirectUris=["http://127.0.0.1:4180/login/oauth2/code/keycloak"],
                attributes={"post.logout.redirect.uris":"http://127.0.0.1:4180/signed-out.html"},
                protocolMappers=[dict(name="workspace roles",protocol="openid-connect",
                    protocolMapper="oidc-usermodel-realm-role-mapper",
                    config={"multivalued":"true","claim.name":"landiq_roles","jsonType.label":"String","id.token.claim":"true"})])
    def execution(provider,priority):
        return dict(authenticator=provider,requirement="REQUIRED",priority=priority,authenticatorFlow=False,userSetupAllowed=False)
    return dict(realm="landiq",enabled=True,displayName="LANDIQ GOV",loginTheme="landiq",sslRequired="external",
                bruteForceProtected=True,registrationAllowed=False,resetPasswordAllowed=False,
                browserFlow="Workspace MFA",authenticationFlows=[dict(alias="Workspace MFA",providerId="basic-flow",
                    topLevel=True,builtIn=False,authenticationExecutions=[execution("auth-username-password-form",10),execution("auth-otp-form",20)])],
                roles={"realm":[dict(name=r) for r in roles]},clients=[client],users=users)
if __name__=="__main__":
    print(json.dumps(make_realm(json.loads(pathlib.Path(sys.argv[1]).read_text()))))
