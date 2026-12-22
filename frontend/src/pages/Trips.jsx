import { useEffect, useState } from "react";
import api from "../Api";
import { formatDay, formatPrice, formatTime } from "../utils/format.js";
import "../styles/admin.css";

const TripsPage = () => {
  const [trips, setTrips] = useState([]);

  useEffect(() => {
    api.get("/trips").then((res) => {
      setTrips(res.data);
    });
  }, []);

  return (
    <>
      <header className="page-band">
        <div className="container">
          <h1>All trips</h1>
        </div>
      </header>
      <div className="container page-body table-wrap">
        <table>
          <thead>
            <tr>
              <th>Route</th>
              <th>Date</th>
              <th>Leaves</th>
              <th>Price</th>
            </tr>
          </thead>
          <tbody>
            {trips.map((trip) => (
              <tr key={trip.id}>
                <td>
                  {trip.from} to {trip.to}
                </td>
                <td>{formatDay(trip.date)}</td>
                <td>{formatTime(trip.date)}</td>
                <td>{formatPrice(trip.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
};

export default TripsPage;
