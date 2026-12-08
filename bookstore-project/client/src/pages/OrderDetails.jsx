
import { Link, useParams } from "react-router-dom";

export default function OrderDetails() {
  const { id } = useParams();

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-bold">
        Order Details
      </h1>

      <div className="rounded-xl border bg-white p-6">
        <p className="mb-4 text-gray-600">
          Order ID: {id}
        </p>

        <p className="text-gray-500">
          Order information will appear here.
        </p>

        <Link
          to="/orders"
          className="mt-6 inline-block rounded-lg bg-orange-500 px-5 py-3 text-white"
        >
          Back to Orders
        </Link>
      </div>
    </div>
  );
}
