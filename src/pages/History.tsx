import { useEffect, useState } from 'react';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '../services/firebase';
import { Activity } from 'lucide-react';

interface PredictionRecord {
  id: string;
  age?: number | '';
  gender?: string;
  temperature?: number | '';
  spo2?: number | '';
  map?: number | '';
  risk_score?: number;
  risk_level?: string;
  timestamp?: {
    toDate: () => Date;
  };
}

const History = () => {
  const [records, setRecords] = useState<PredictionRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setRecords([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const q = query(
          collection(db, 'users', user.uid, 'predictions'),
          orderBy('timestamp', 'desc'),
          limit(50)
        );
        const querySnapshot = await getDocs(q);
        const fetchedRecords = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as PredictionRecord[];
        setRecords(fetchedRecords);
      } catch (error) {
        console.error("Error fetching history: ", error);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  return (
    <div>
      <h1 style={{ marginBottom: '24px', fontSize: '1.8rem', color: 'var(--color-blue)' }}>Prediction History</h1>
      
      <div className="glass-panel" style={{ overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center' }}>Loading history...</div>
        ) : records.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <Activity size={48} style={{ margin: '0 auto 16px', opacity: 0.5 }} />
            No predictions found.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="history-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Age</th>
                  <th>Gender</th>
                  <th>Temp</th>
                  <th>SpO2</th>
                  <th>MAP</th>
                  <th>Score</th>
                  <th>Risk Level</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id}>
                    <td>{record.timestamp ? new Date(record.timestamp.toDate()).toLocaleString() : 'N/A'}</td>
                    <td>{record.age}</td>
                    <td>{record.gender}</td>
                    <td>{record.temperature}°C</td>
                    <td>{record.spo2}%</td>
                    <td>{record.map}</td>
                    <td style={{ fontWeight: 600 }}>{record.risk_score !== undefined ? `${Math.round(record.risk_score * 100)}%` : 'N/A'}</td>
                    <td>
                      <span className={`badge badge-${record.risk_level?.toLowerCase()}`}>
                        {record.risk_level}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default History;
