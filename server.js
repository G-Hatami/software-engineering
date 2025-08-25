require("dotenv").config();
const cors = require("cors");

const mysql = require("mysql2");
const express = require("express");

const app = express();
const port = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// MySQL Connection
const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
});

// Test the Database Connection
db.connect((err) => {
    if (err) {
        console.error("Error connecting to MySQL:", err.message);
    } else {
        console.log("Connected to MySQL database!");
    }
});

// Route to Fetch All Doctors
app.get("/doctors", (req, res) => {
    const query = "SELECT * FROM doctor";
    db.query(query, (err, results) => {
        if (err) {
            console.error("Error executing query:", err.message);
            res.status(500).send("An error occurred while fetching doctors.");
        } else {
            res.status(200).json(results); // Ensure it returns JSON
        }
    });
});
//increase the fee doctor
app.put('/increase_fee/:auth_ID', (req, res) => {
    const auth_ID = req.params.auth_ID;

    const selectQuery = `
        SELECT d.auth_ID,
            CASE
                WHEN d.fee < 250000 THEN d.fee + 20000
                WHEN d.fee >= 250000 THEN d.fee + 50000
            END AS increased_fee
        FROM doctor AS d
        WHERE d.auth_ID = ? AND d.speciality IS NOT NULL;
    `;
    //necessary errors
    db.query(selectQuery, [auth_ID], (err, results) => {
        if (err) {
            console.error('Error fetching increased fee:', err);
            res.status(500).send('Error fetching increased fee');
            return;
        }

        if (results.length === 0) {
            res.status(404).send('Doctor not found');
            return;
        }

        const increasedFee = results[0].increased_fee;
        // update the fee in database
        const updateQuery = `
            UPDATE doctor
            SET fee = ?
            WHERE auth_ID = ?;
        `;

        db.query(updateQuery, [increasedFee, auth_ID], (err, updateResults) => {
            if (err) {
                console.error('Error updating fee:', err);
                res.status(500).send('Error updating fee');
                return;
            }

            res.send({
                auth_ID: auth_ID,
                updated_fee: increasedFee,
                message: 'Fee updated successfully',
            });
        });
    });
});

//discount the fee for doctor
app.put('/get_discounted_fee/:auth_ID', (req, res) => {
    const auth_ID = req.params.auth_ID;

    // Query to calculate the discounted fee
    const selectQuery = `
        SELECT d.auth_ID,
            CASE
                WHEN d.fee < 250000 THEN d.fee - 20000
                WHEN d.fee >= 250000 THEN d.fee - 50000
            END AS discounted_fee
        FROM doctor AS d
        WHERE d.auth_ID = ? AND d.speciality IS NOT NULL;
    `;

    // First, fetch the discounted fee
    db.query(selectQuery, [auth_ID], (err, results) => {
        if (err) {
            console.error('Error fetching discounted fee:', err);
            res.status(500).send('Error fetching discounted fee');
            return;
        }

        if (results.length === 0) {
            res.status(404).send('Doctor not found');
            return;
        }

        const discountedFee = results[0].discounted_fee;

        // Query to update the fee in the database
        const updateQuery = `
            UPDATE doctor
            SET fee = ?
            WHERE auth_ID = ?;
        `;

        // Update the doctor's fee to the discounted fee
        db.query(updateQuery, [discountedFee, auth_ID], (err, updateResults) => {
            if (err) {
                console.error('Error updating fee:', err);
                res.status(500).send('Error updating fee');
                return;
            }

            res.send({
                auth_ID: auth_ID,
                updated_fee: discountedFee,
                message: 'Fee updated successfully',
            });
        });
    });
});

// API to get patient and nurse information based on room number
app.get('/patients_in_room', (req, res) => {
    const roomNumber = req.query.room;  // Get room number from query params

    if (!roomNumber) {
        return res.status(400).send('Room number is required');
    }

    // SQL query to get patient and nurse names for the given room
    const query = `
        SELECT Patient.pname, Patient.room, Nurse.nname
        FROM Patient
        JOIN service ON Patient.patient_ID = service.patient_ID
        JOIN Nurse ON service.nurse_ID = Nurse.nurse_ID
        WHERE Patient.room = ?;
    `;

    db.query(query, [roomNumber], (err, results) => {
        if (err) {
            console.error('Error executing query:', err);
            res.status(500).send('Error executing query');
            return;
        }

        if (results.length === 0) {
            return res.status(404).send('No patients found in the specified room');
        }

        res.json(results);
    });
});
//patients with more than 1 assigned nurse
app.get('/patients_with_multiple_nurses', (req, res) => {
    // SQL query to get patients with more than one assigned nurse
    const query = `
        SELECT Patient.pname, COUNT(service.nurse_ID) AS NurseCount
        FROM Patient
        JOIN service ON Patient.patient_ID = service.patient_ID
        GROUP BY Patient.pname
        HAVING COUNT(service.nurse_ID) > 1;
    `;

    db.query(query, (err, results) => {
        if (err) {
            console.error('Error executing query:', err);
            res.status(500).send('Error executing query');
            return;
        }

        if (results.length === 0) {
            return res.status(404).send('No patients found with more than one nurse');
        }

        res.json(results); // Send results as JSON
    });
});
//doctors who are not in the treatment table (doctors without patients)
app.get('/doctors_without_treatments', (req, res) => {
    const query = `
        SELECT Dr_ID, dname
        FROM Doctor
        WHERE Dr_ID NOT IN (
            SELECT DISTINCT Dr_ID
            FROM treatment
        );
    `;

    db.query(query, (err, results) => {
        if (err) {
            console.error('Error executing query:', err);
            return res.status(500).send('Error executing query');
        }

        if (results.length === 0) {
            return res.status(404).send('No doctors found not in treatment');
        }

        res.json(results); // Return the results as JSON
    });
});
// API for patient page
//doctor with the highest fee
app.get('/highest_fee_doctor', (req, res) => {
    const query = `
        SELECT dname, fee
        FROM doctor
        ORDER BY fee DESC
        LIMIT 1;
    `;

    db.query(query, (err, results) => {
        if (err) {
            console.error('Error executing query:', err);
            res.status(500).send('Error executing query');
            return;
        }

        if (results.length === 0) {
            return res.status(404).send('No doctor found');
        }

        res.json(results[0]);
    });
});

//get doctors by speciality
app.get('/doctors_by_speciality', (req, res) => {
    const speciality = req.query.speciality;

    if (!speciality) {
        return res.status(400).send('Speciality is required');
    }

    const query = `
        SELECT d.dname
        FROM doctor AS d
        JOIN doctor_speciality AS s ON s.Dr_ID = d.Dr_ID
        WHERE s.speciality = ?;
    `;

    db.query(query, [speciality], (err, results) => {
        if (err) {
            console.error('Error executing query:', err);
            res.status(500).send('Error executing query');
            return;
        }

        if (results.length === 0) {
            return res.status(404).send('No doctors found for the given speciality');
        }

        res.json(results);
    });
});

//doctors without speciality
app.get('/doctors_without_speciality', (req, res) => {
    const query = `
        SELECT DISTINCT d.Dr_ID, d.dname
        FROM doctor AS d
        WHERE d.Dr_ID NOT IN (
            SELECT DISTINCT s.Dr_ID
            FROM doctor_speciality AS s
        );
    `;

    db.query(query, (err, results) => {
        if (err) {
            console.error('Error executing query:', err);
            res.status(500).send('Error executing query');
            return;
        }

        if (results.length === 0) {
            return res.status(404).send('No doctors found without speciality');
        }

        res.json(results);
    });
});
// doctors with max fee in their speciality
app.get('/doctors_max_fee_by_speciality', (req, res) => {
    const speciality = req.query.speciality;  // Get the speciality from query params

    if (!speciality) {
        return res.status(400).send('Speciality is required');
    }

    const query = `
        SELECT Dr_ID, dname, speciality, MAX(fee) AS MaxFee
        FROM Doctor
        WHERE speciality = ?
        GROUP BY Dr_ID, dname, speciality;
    `;

    db.query(query, [speciality], (err, results) => {
        if (err) {
            console.error('Error executing query:', err);
            return res.status(500).send('Error executing query');
        }


        if (results.length === 0) {
            return res.status(404).send('No doctors found for the given speciality');
        }

        res.json(results);
    });
});
//make appointment for patient
// 1. get Doctors by Speciality
app.get('/doctors/:speciality', (req, res) => {
    const speciality = decodeURIComponent(req.params.speciality); // Decodes URL-encoded string

    const query = 'SELECT Dr_ID, dname FROM doctor WHERE speciality = ?';

    db.query(query, [speciality], (err, results) => {
        if (err) return res.status(500).json({ error: 'Database error' });

        res.json(results);
    });
});

// 2. Set an Appointment
app.post('/appointment', (req, res) => {
    const { auth_ID, doctor_ID } = req.body;

    // Step 1: Get the patient_ID based on auth_ID
    const getPatientQuery = 'SELECT patient_ID FROM authentication WHERE auth_ID = ?';

    db.query(getPatientQuery, [auth_ID], (err, results) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        if (results.length === 0) return res.status(404).json({ error: 'Patient not found' });

        const patient_ID = results[0].patient_ID;

        // Step 2: Insert the patient_ID and doctor_ID into the treatment table
        const insertQuery = 'INSERT INTO treatment (patient_ID, Dr_ID) VALUES (?, ?)';

        db.query(insertQuery, [patient_ID, doctor_ID], (err, result) => {
            if (err) return res.status(500).json({ error: 'Database error' });

            res.json({ message: 'Appointment set successfully' });
        });
    });
});
//API for nurse page
//nurse work shifts based on illness
app.post("/get_nurse_shifts", (req, res) => {
    const { illness } = req.body;

    if (!illness) {
        return res.status(400).json({ error: "Illness is required" });
    }

    const query = `
      SELECT n.nname , n.nwork_shift
      FROM nurse AS n
      JOIN service AS s ON n.nurse_ID = s.nurse_ID
      JOIN patient AS p ON s.patient_ID = p.patient_ID
      WHERE p.illness = ?
    `;

    db.query(query, [illness], (err, results) => {
        if (err) {
            console.error("Error executing query: ", err);
            return res.status(500).json({ error: "Database query error" });
        }

        if (results.length === 0) {
            return res.status(404).json({ message: "No nurse shifts found for this illness" });
        }

        res.json({ shifts: results });
    });
});
//MC_NUM of doctors that work with a department
app.post("/get_mc_nums", (req, res) => {
    const { department } = req.body;

    if (!department) {
        return res.status(400).json({ error: "Department is required." });
    }

    const query = `
      SELECT DISTINCT d.MC_NUM , d.dname
      FROM doctor AS d 
      JOIN work AS w ON d.Dr_ID = w.Dr_ID 
      JOIN nurse AS n ON w.nurse_ID = n.nurse_ID 
      WHERE n.department = ?;
    `;

    db.query(query, [department], (err, results) => {
        if (err) {
            console.error("Query execution error:", err);
            return res.status(500).json({ error: "Internal server error." });
        }

        res.status(200).json({ mc_nums: results });
    });
});
//approved insurance provider based on department
app.get('/insurance', (req, res) => {
    // Get the department from query parameters
    const department = req.query.department;

    if (!department) {
        return res.status(400).json({ error: 'Department parameter is required' });
    }

    const sqlQuery = `
      SELECT DISTINCT p.insurance
      FROM patient AS p
      JOIN service AS s ON p.patient_ID = s.patient_ID
      JOIN nurse AS n ON s.nurse_ID = n.nurse_ID
      WHERE n.department = ?;
    `;

    db.query(sqlQuery, [department], (err, results) => {
        if (err) {
            console.error('Error executing query: ', err);
            return res.status(500).json({ error: 'Database query failed' });
        }

        res.json({ insurance: results });
    });
});

//update the work shift for nurses
app.put('/update_shift', (req, res) => {
    // Extract previousShift and newShift from the request body
    const { previousShift, newShift } = req.body;


    if (!previousShift || !newShift) {
        return res.status(400).json({ error: 'Both previousShift and newShift are required' });
    }

    // SQL query to update the nurse's shift
    const sqlQuery = `
      UPDATE nurse
      SET nwork_shift = ?
      WHERE nwork_shift = ?;
    `;


    db.query(sqlQuery, [newShift, previousShift], (err, results) => {
        if (err) {
            console.error('Error executing query: ', err);
            return res.status(500).json({ error: 'Database query failed' });
        }

        res.json({ message: `${results.affectedRows} rows updated` });
    });
});
//get patient names whose is under treatment of a doctor with speciality
app.get("/patients_by_speciality", (req, res) => {
    const { speciality } = req.query;

    if (!speciality) {
        return res.status(400).json({ error: "Speciality is required" });
    }

    const sqlQuery = `
      SELECT Patient.pname
      FROM Patient 
      JOIN treatment ON Patient.patient_ID = treatment.patient_ID 
      JOIN Doctor ON treatment.Dr_ID = Doctor.Dr_ID 
      WHERE Doctor.speciality = ?;
    `;

    // Execute the query with the provided speciality
    db.query(sqlQuery, [speciality], (err, results) => {
        if (err) {
            console.error("Error executing query:", err);
            return res.status(500).json({ error: "Database query failed" });
        }

        // Return the query results as JSON
        res.json(results);
    });
});

//get patients without insurance
app.get("/patients_without_insurance", (req, res) => {
    const sqlQuery = `
      SELECT patient_ID, pname, illness, room 
      FROM Patient 
      WHERE insurance IS NULL;
    `;

    db.query(sqlQuery, (err, results) => {
        if (err) {
            console.error("Error executing query:", err);
            return res.status(500).json({ error: "Database query failed" });
        }

        res.json(results);
    });
});
//get patients not in the service but in treatment table
app.get("/patients_not_in_service", (req, res) => {
    const sqlQuery = `
     SELECT DISTINCT t.patient_ID, p.pname
     FROM treatment AS t
     JOIN patient AS p ON t.patient_ID = p.patient_ID
     WHERE t.patient_ID NOT IN (SELECT s.patient_ID FROM service AS s);

    `;

    // Execute the query
    db.query(sqlQuery, (err, results) => {
        if (err) {
            console.error("Error executing query:", err);
            return res.status(500).json({ error: "Database query failed" });
        }

        // Return the query results as JSON
        res.json(results);
    });
});

// //sign in a new patient
// sign up endpoint
app.post('/signup', (req, res) => {
    const user_type = req.body.user_type; // ?user_type=patient / doctor / nurse
    const { password } = req.body;

    console.log("=== Signup request received ===");
    console.log(password);

    console.log(typeof user_type);

    console.log("User type:", user_type);
    console.log("Payload:", JSON.stringify(req.body, null, 2));

    if (!user_type || !password) {
        return res.status(400).json({ error: 'user_type and password are required' });
    }

    db.beginTransaction((err) => {
        if (err) return res.status(500).json({ error: 'Transaction failed to start' });

        let insertQuery, insertValues, idField;

        // ---------------- PATIENT ----------------
        if (user_type === "patient") {
            const { pname, illness, insurance, pphone } = req.body;
            if (!pname || !illness || !pphone) {
                return res.status(400).json({ error: 'Missing patient fields' });
            }

            insertQuery = 'INSERT INTO patient (pname, illness, insurance, pphone, auth_ID) VALUES (?, ?, ?, ?, ?)';
            insertValues = [pname, illness, insurance, pphone, null];
            idField = "patient_ID";

            db.query(insertQuery, insertValues, (err, result) => {
                if (err) return db.rollback(() => res.status(500).json({ error: 'Failed to insert patient' }));

                const patient_ID = result.insertId;

                // patient_phone
                db.query('INSERT INTO patient_phone (pphone, patient_ID) VALUES (?, ?)', [pphone, patient_ID], (err) => {
                    if (err) return db.rollback(() => res.status(500).json({ error: 'Failed to insert patient phone' }));

                    // authentication
                    db.query(
                        'INSERT INTO authentication (user_type, password, patient_ID) VALUES (?, ?, ?)',
                        [user_type, password, patient_ID],
                        (err, result) => {
                            if (err) return db.rollback(() => res.status(500).json({ error: 'Failed to insert authentication' }));

                            const auth_ID = result.insertId;

                            db.query('UPDATE patient SET auth_ID = ? WHERE patient_ID = ?', [auth_ID, patient_ID], (err) => {
                                if (err) return db.rollback(() => res.status(500).json({ error: 'Failed to update patient auth_ID' }));

                                db.commit((err) => {
                                    if (err) return db.rollback(() => res.status(500).json({ error: 'Transaction commit failed' }));
                                    res.status(200).json({ message: "Patient signed up successfully", patient_ID, auth_ID });
                                });
                            });
                        }
                    );
                });
            });
        }

        // ---------------- DOCTOR ----------------
        else if (user_type === "doctor") {
            const { dname, MC_NUM, speciality, dwork_shift, fee, dphone } = req.body;
            if (!dname || !MC_NUM || !speciality || !dwork_shift || !fee || !dphone) {
                return res.status(400).json({ error: 'Missing doctor fields' });
            }
        
            const formattedShift = dwork_shift.length === 5 ? dwork_shift + ":00" : dwork_shift;
        
            // مرحله 0: گرفتن آخرین Dr_ID
            db.query('SELECT MAX(Dr_ID) AS maxId FROM doctor', (err, result) => {
                if (err) return db.rollback(() => res.status(500).json({ error: 'Failed to get last Dr_ID' }));
        
                const newDrID = (result[0].maxId || 0) + 1; // تولید Dr_ID جدید
        
                insertQuery = 'INSERT INTO doctor (Dr_ID, dname, MC_NUM, speciality, dwork_shift, fee, dphone, auth_ID) VALUES (?, ?, ?, ?, ?, ?, ?, ?)';
                insertValues = [newDrID, dname, MC_NUM, speciality, formattedShift, fee, dphone, null];
        
                idField = "Dr_ID";
                console.log('hihhhhhhhih');
                console.log(insertValues);
        
                db.query(insertQuery, insertValues, (err, result) => {
                    if (err) {
                        console.error("MySQL Insert Error for doctor:", err);
                        return db.rollback(() => res.status(500).json({ error: 'Failed to insert doctor' }));
                    }
        
                    const Dr_ID = newDrID; // این همان مقدار دستی است
        
                    // doctor_phone
                    db.query('INSERT INTO doctor_phone (dphone, Dr_ID) VALUES (?, ?)', [dphone, Dr_ID], (err) => {
                        if (err) return db.rollback(() => res.status(500).json({ error: 'Failed to insert doctor phone' }));
        
                        // doctor_speciality
                        db.query('INSERT INTO doctor_speciality (speciality, Dr_ID) VALUES (?, ?)', [speciality, Dr_ID], (err) => {
                            if (err) return db.rollback(() => res.status(500).json({ error: 'Failed to insert doctor speciality' }));
        
                            // authentication
                            db.query(
                                'INSERT INTO authentication (user_type, password, Dr_ID) VALUES (?, ?, ?)',
                                [user_type, password, Dr_ID],
                                (err, result) => {
                                    if (err) return db.rollback(() => res.status(500).json({ error: 'Failed to insert authentication' }));
        
                                    const auth_ID = result.insertId;
        
                                    db.query('UPDATE doctor SET auth_ID = ? WHERE Dr_ID = ?', [auth_ID, Dr_ID], (err) => {
                                        if (err) return db.rollback(() => res.status(500).json({ error: 'Failed to update doctor auth_ID' }));
        
                                        db.commit((err) => {
                                            if (err) return db.rollback(() => res.status(500).json({ error: 'Transaction commit failed' }));
                                            res.status(200).json({ message: "Doctor signed up successfully", Dr_ID, auth_ID });
                                        });
                                    });
                                }
                            );
                        });
                    });
                });
            });
        }
        

        // ---------------- NURSE ----------------
        else if (user_type === "nurse") {
    const { nname, contract, department, nwork_shift } = req.body;
    if (!nname || !contract || !department || !nwork_shift) {
        return res.status(400).json({ error: 'Missing nurse fields' });
    }

    const formattedShift = nwork_shift.length === 5 ? nwork_shift + ":00" : nwork_shift; // HH:MM → HH:MM:SS

    // گرفتن آخرین nurse_ID
    db.query('SELECT MAX(nurse_ID) AS maxId FROM nurse', (err, result) => {
        if (err) return db.rollback(() => res.status(500).json({ error: 'Failed to get last nurse_ID' }));

        const newNurseID = (result[0].maxId || 0) + 1; // تولید nurse_ID جدید

        const insertQuery = 'INSERT INTO nurse (nurse_ID, nname, contract, department, nwork_shift, auth_ID) VALUES (?, ?, ?, ?, ?, ?)';
        const insertValues = [newNurseID, nname, contract, department, formattedShift, null];

        db.query(insertQuery, insertValues, (err, result) => {
            if (err) {
                console.error("MySQL Insert Error for nurse:", err);
                return db.rollback(() => res.status(500).json({ error: 'Failed to insert nurse' }));
            }

            const nurse_ID = newNurseID;

            // authentication
            db.query(
                'INSERT INTO authentication (user_type, password, nurse_ID) VALUES (?, ?, ?)',
                [user_type, password, nurse_ID],
                (err, result) => {
                    if (err) return db.rollback(() => res.status(500).json({ error: 'Failed to insert authentication' }));

                    const auth_ID = result.insertId;

                    db.query('UPDATE nurse SET auth_ID = ? WHERE nurse_ID = ?', [auth_ID, nurse_ID], (err) => {
                        if (err) return db.rollback(() => res.status(500).json({ error: 'Failed to update nurse auth_ID' }));

                        db.commit((err) => {
                            if (err) return db.rollback(() => res.status(500).json({ error: 'Transaction commit failed' }));
                            res.status(200).json({ message: "Nurse signed up successfully", nurse_ID, auth_ID });
                        });
                    });
                }
            );
        });
    });
}


        else {
            return res.status(400).json({ error: 'Invalid user_type' });
        }
    });
});


// app.post('/signup', (req, res) => {
//     const { pname, illness, insurance, pphone, password } = req.body;

//     // Validate input
//     if (!pname || !illness || !pphone || !password) {
//       return res.status(400).json({ error: 'All fields are required' });
//     }

//     // Start a transaction
//     db.beginTransaction((err) => {
//       if (err) {
//         return res.status(500).json({ error: 'Transaction failed to start' });
//       }

//       // Step 1: Insert into the patient table
//       const insertPatientQuery = 'INSERT INTO patient (pname, illness, insurance, pphone, auth_ID) VALUES (?, ?, ?, ?, ?)';
//       db.query(insertPatientQuery, [pname, illness, insurance, pphone, null], (err, result) => {
//         if (err) {
//           return db.rollback(() => {
//             res.status(500).json({ error: 'Failed to insert patient' });
//           });
//         }

//         const patient_ID = result.insertId;

//         // Step 2: Insert into the patient_phone table
//         const insertPhoneQuery = 'INSERT INTO patient_phone (pphone, patient_ID) VALUES (?, ?)';
//         db.query(insertPhoneQuery, [pphone, patient_ID], (err) => {
//           if (err) {
//             return db.rollback(() => {
//               res.status(500).json({ error: 'Failed to insert phone number' });
//             });
//           }

//           // Step 3: Insert into the authentication table
//           const insertAuthQuery = 'INSERT INTO authentication (user_type, password, patient_ID) VALUES (?, ?, ?)';
//           db.query(insertAuthQuery, ['patient', password, patient_ID], (err, result) => {
//             if (err) {
//               return db.rollback(() => {
//                 res.status(500).json({ error: 'Failed to insert authentication' });
//               });
//             }

//             const auth_ID = result.insertId;

//             // Step 4: Update the patient table with the generated auth_ID
//             const updatePatientQuery = 'UPDATE patient SET auth_ID = ? WHERE patient_ID = ?';
//             db.query(updatePatientQuery, [auth_ID, patient_ID], (err) => {
//               if (err) {
//                 return db.rollback(() => {
//                   res.status(500).json({ error: 'Failed to update patient with auth_ID' });
//                 });
//               }

//               // Commit the transaction
//               db.commit((err) => {
//                 if (err) {
//                   return db.rollback(() => {
//                     res.status(500).json({ error: 'Transaction commit failed' });
//                   });
//                 }

//                 // Return the patient_ID and auth_ID in the response
//                 res.status(200).json({ message: 'Patient signed up successfully', patient_ID, auth_ID });
//               });
//             });
//           });
//         });
//       });
//     });
// });

// Authentication Route
app.post("/authenticate", (req, res) => {
    try {
        console.log("Request received at /authenticate");
        console.log("Request headers:", req.headers);
        console.log("Request body:", req.body);

        const { auth_ID, password } = req.body; // Extract auth_ID and password

        if (!auth_ID || !password) {
            return res.status(400).send("auth_ID and password are required.");
        }

        // Your database query logic here
        const query = "SELECT * FROM authentication WHERE auth_ID = ? AND password = ?";
        db.query(query, [auth_ID, password], (err, results) => {
            if (err) {
                console.error("Error executing query:", err.message);
                return res.status(500).send("An error occurred during authentication.");
            }

            if (results.length > 0) {
                const user = results[0];
                res.status(200).json({
                    message: "Authentication successful!",
                    user,
                });
            } else {
                res.status(401).json({ message: "Invalid auth_ID or password." });
            }
        });
    } catch (err) {
        console.error("Error handling /authenticate:", err);
        res.status(500).send("An unexpected error occurred.");
    }
});


// Start the Server
app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
});