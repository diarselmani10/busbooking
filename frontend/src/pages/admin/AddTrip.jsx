import { useEffect, useState } from "react";
import api from "../../Api";
import "../../styles/admin.css";

const AddTripPage = () => {
  const [buses, setBuses] = useState([]);
  const [form, setForm] = useState({
    from: "",
    to: "",
    date: "",
    price: "",
    busId: "",
  });

  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    api.get("/buses").then((res) => setBuses(res.data));
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      await api.post("/trips", {
        ...form,
        price: Number(form.price),
        busId: Number(form.busId),
      });

      setSuccess(true);
      setMessage("Trip added.");
      setForm({ from: "", to: "", date: "", price: "", busId: "" });
    } catch (err) {
      setSuccess(false);
      setMessage("We couldn't add this trip. Check the details and try again.");
      console.error(err);
    }
  };

  return (
    <>
      <header className="page-band">
        <div className="container">
          <h1>Add a trip</h1>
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
            From
            <input
              name="from"
              value={form.from}
              onChange={handleChange}
              required
            />
          </label>
          <label className="field">
            To
            <input name="to" value={form.to} onChange={handleChange} required />
          </label>
          <label className="field">
            Departure
            <input
              type="datetime-local"
              name="date"
              value={form.date}
              onChange={handleChange}
              required
            />
          </label>
          <label className="field">
            Price in euros
            <input
              type="number"
              name="price"
              min="0"
              step="0.01"
              value={form.price}
              onChange={handleChange}
              required
            />
          </label>
          <label className="field">
            Bus
            <select
              name="busId"
              value={form.busId}
              onChange={handleChange}
              required
            >
              <option value="">Choose a bus</option>
              {buses.map((bus) => (
                <option key={bus.id} value={bus.id}>
                  {bus.busNumber}, {bus.totalSeats} seats
                </option>
              ))}
            </select>
          </label>

          <button type="submit" className="btn btn-primary btn-block">
            Add trip
          </button>
        </form>
      </div>
    </>
  );
};

export default AddTripPage;
