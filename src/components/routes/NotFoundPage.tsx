import { Link } from "react-router-dom";

export default function NotFoundPage() {
    return (
        <div className="not-found">
            <h2>Game Not Found</h2>
            <Link to="/">Back to Home</Link>
        </div>
    );
}
