import React, { useState } from 'react';

// ==========================================
// SLIDE 1 CONCEPT: React Props (Parent -> Child)
// ==========================================
// Just like StudentCard({ name, course }) in Slide 1:
// CustomerCard is a child component that receives customerId, customerName,
// and updateCount as read-only props from its parent component.
export function CustomerCard({ customerId, customerName, updateCount }) {
  return (
    <div style={{
      backgroundColor: '#ffffff',
      border: '1px solid #e0e0e0',
      borderRadius: '8px',
      padding: '16px',
      marginTop: '16px',
      boxShadow: '0 2px 4px rgba(0,0,0,0.06)'
    }}>
      <h3 style={{ margin: '0 0 8px 0', color: '#2c3e50' }}>
        Customer Details (via Props)
      </h3>
      <p style={{ margin: '4px 0' }}><strong>Customer ID:</strong> {customerId}</p>
      <p style={{ margin: '4px 0' }}><strong>Customer Name:</strong> {customerName}</p>
      <p style={{ margin: '4px 0' }}><strong>Total Updates:</strong> {updateCount}</p>

      {/* Thank you message when updated */}
      {updateCount > 0 && (
        <div style={{
          marginTop: '12px',
          padding: '10px 14px',
          backgroundColor: '#e8f5e9',
          borderLeft: '4px solid #4caf50',
          borderRadius: '4px',
          color: '#2e7d32',
          fontWeight: '500'
        }}>
          ✅ Thank you, <strong>{customerName}</strong>! Customer ID <strong>#{customerId}</strong> has been updated successfully (Total updates: <strong>{updateCount} {updateCount === 1 ? 'time' : 'times'}</strong>).
        </div>
      )}
    </div>
  );
}

// ==========================================
// SLIDE 2 CONCEPT: React State (useState Hook)
// ==========================================
// Just like Counter() with const [count, setCount] = useState(0) in Slide 2:
// CustomerTracker holds dynamic state memory that updates over time.
export default function CustomerTracker() {
  // Slide 2: Component State
  const [customerId, setCustomerId] = useState('C101');
  const [customerName, setCustomerName] = useState('Anu');
  const [updateCount, setUpdateCount] = useState(0);
  const [newIdInput, setNewIdInput] = useState('');

  // Event handler to update customer ID and increment update counter
  const handleUpdate = () => {
    if (!newIdInput.trim()) {
      alert('Please enter a valid Customer ID!');
      return;
    }

    const newId = newIdInput.trim();
    const newCount = updateCount + 1;

    // Update customerId and increment update counter
    setCustomerId(newId);
    setUpdateCount(newCount);

    // Professional pop-up alert
    const times = newCount === 1 ? '1 time' : `${newCount} times`;
    alert(`✅ Thank you, ${customerName}!\n\nCustomer ID: #${newId}\nStatus: Record updated successfully.\nTotal Updates: ${times}`);

    // Clear input field
    setNewIdInput('');
  };

  return (
    <div style={{
      maxWidth: '480px',
      margin: '24px auto',
      padding: '24px',
      fontFamily: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif',
      backgroundColor: '#f8fafc',
      borderRadius: '12px',
      border: '1px solid #e2e8f0'
    }}>
      <h2 style={{ color: '#1e293b', marginTop: 0 }}>
        Customer ID Update Tracker
      </h2>
      <p style={{ color: '#64748b', fontSize: '14px' }}>
        Combines <strong>Slide 1 (Props)</strong> and <strong>Slide 2 (State)</strong>.
      </p>

      {/* Input controls to change Customer ID */}
      <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
        <input
          type="text"
          placeholder="Enter new Customer ID (e.g. C102)"
          value={newIdInput}
          onChange={(e) => setNewIdInput(e.target.value)}
          style={{
            flex: 1,
            padding: '10px 12px',
            border: '1px solid #cbd5e1',
            borderRadius: '6px',
            fontSize: '14px'
          }}
        />
        <button
          onClick={handleUpdate}
          style={{
            backgroundColor: '#2563eb',
            color: '#ffffff',
            border: 'none',
            borderRadius: '6px',
            padding: '10px 18px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer'
          }}
        >
          Update ID
        </button>
      </div>

      {/* Slide 1 Concept: Passing State values into Child Component via Props */}
      <CustomerCard
        customerId={customerId}
        customerName={customerName}
        updateCount={updateCount}
      />
    </div>
  );
}
