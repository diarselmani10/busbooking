import { useState } from "react";
import api from "../../Api";
import "../../styles/admin.css";

const AddBusPage = () => {
  const [busNumber, setBusNumber] = useState("");
  const [capacity, setCapacity] = useState("");
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      await api.post("/buses", {
        busNumber,
        capacity: Number(capacity),
      });

      setSuccess(true);
      setMessage("Bus added.");
      setBusNumber("");
      setCapacity("");
    } catch (err) {
      setSuccess(false);
      setMessage("We couldn't add this bus. Check the details and try again.");
      console.error(err);
    }
  };

  return (
    <>
      <header className="page-band">
        <div className="container">
          <h1>Add a bus</h1>
        </div>
      </header>
      <div className="container page-body">
        <form onSubmit={handleSubmit} className="admin-form">
          {message && (
            <p
              className={`alert ${success ? "alert-success" : "alert-error"}`}
              role="status"
            >
              {message}
            </p>
          )}

          <label className="field">
            Bus number
            <input
              placeholder="KOS-01-123"
              value={busNumber}
              onChange={(e) => setBusNumber(e.target.value)}
              required
            />
          </label>

          <label className="field">
            Total seats
            <input
              type="number"
              min="1"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              required
            />
          </label>

          <button type="submit" className="btn btn-primary btn-block">
            Add bus
          </button>
        </form>
      </div>
    </>
  );
};

export default AddBusPage;
