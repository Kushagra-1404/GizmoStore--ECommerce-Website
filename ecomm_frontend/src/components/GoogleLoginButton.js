import React from "react";
import { Button } from "react-bootstrap";

// Sends the browser to the backend, which redirects to Google.
// After Google, the backend redirects back to /oauth2/redirect?token=... (see OAuth2RedirectPage).
function GoogleLoginButton() {
    return (
        <Button
            as="a"
            href={`${process.env.REACT_APP_API_URL}/oauth2/authorization/google`}
            variant="outline-dark"
            style={{ width: "100%" }}
        >
            <i className="fab fa-google" style={{ marginRight: 8 }}></i>
            Continue with Google
        </Button>
    );
}

export default GoogleLoginButton;
