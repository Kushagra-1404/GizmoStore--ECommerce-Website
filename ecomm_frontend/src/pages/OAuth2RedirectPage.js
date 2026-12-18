import React, { useEffect, useState } from "react";
import { Alert, Container } from "react-bootstrap";
import { useDispatch } from "react-redux";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import axios from "../axios";
import Loading from "../components/Loading";
import { setUser } from "../features/userSlice";

// After Google login the backend redirects here:
//   success: /oauth2/redirect?token=<JWT>
//   failure: /oauth2/redirect?error=<message>
// We load the user with the token, store both, and go to the home page.
function OAuth2RedirectPage() {
    const [params] = useSearchParams();
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [error, setError] = useState(params.get("error"));

    useEffect(() => {
        const token = params.get("token");
        if (!token) {
            setError((current) => current || "Google sign-in failed. Please try again.");
            return;
        }
        axios
            .get("/api/users/me", { headers: { Authorization: `Bearer ${token}` } })
            .then(({ data }) => {
                dispatch(setUser({ ...data, token }));
                navigate("/", { replace: true });
            })
            .catch(() => setError("Google sign-in failed. Please try again."));
    }, [params, dispatch, navigate]);

    if (error) {
        return (
            <Container className="pt-4">
                <Alert variant="danger">{error}</Alert>
                <Link to="/login">Back to login</Link>
            </Container>
        );
    }
    return <Loading />;
}

export default OAuth2RedirectPage;
