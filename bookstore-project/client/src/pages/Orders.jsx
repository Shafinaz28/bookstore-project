
import { Link } from "react-router-dom";

export default function Orders() {
  return (
    <div className="mx-auto min-h-screen max-w-6xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-bold">My Orders</h1>

      <div className="rounded-xl border bg-white p-10 text-center">
        <h2 className="mb-3 text-xl font-semibold">
          No Orders Yet
        </h2>

        <p className="mb-6 text-gray-500">
          You have not placed any orders yet.
        </p>

        <Link
          to="/shop"
          className="rounded-lg bg-orange-500 px-6 py-3 text-white hover:bg-orange-600"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}
