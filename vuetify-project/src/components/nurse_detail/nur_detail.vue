<template>
    <header_dash/>
    <v-container class="mt-12">
        <div class="pa-4 my-1" style="border: 1px solid gray; border-radius: 10px;">
            <h3>
            شروع شیفت کاری پرستاران مراقب</h3>
            <div class="d-flex w-50">

                <v-text-field class="" variant="solo" v-model="illness" placeholder="بیماری را وارد کنید (مثال : آنفولانزا)"
                :error-messages="error">    
            </v-text-field>
            <v-btn class="mt-2 mx-5" color="red-darken-4" @click="fetchNurseShifts">
                نمایش شیفت کاری
            </v-btn>
        </div>
        <div v-if="nurseShifts.length !== 0" class="pa-3 w-50" style="border: 1px solid black; border-radius: 10px" >

            <div v-for="j in nurseShifts">
                {{ j.nname }} : {{ j.nwork_shift }}
            </div>
        </div>
        </div>
        <div class="pa-4 my-1" style="border: 1px solid gray; border-radius: 10px;">
            <h3>کد نظام پزشکی پزشکان همکار</h3>
            <div class="d-flex w-50">
                <v-combobox class="w-50" variant="solo" v-model="selectedDepartment" :items="departments" label="انتخاب بخش"
                
                outlined></v-combobox>
                <v-btn  :disabled="selectedDepartment === null"
                color="red-darken-4" class="mx-2 mt-3" @click="fetchMcNums">نمایش کد نظام پزشکی</v-btn>
            </div>

            <div v-if="loading" class="mt-3">Loading...</div>
            <div v-if="error" class="error mt-3">{{ error }}</div>
            <v-data-table v-if="mcNums.length !== 0" :headers="header" :items="mcNums" hover
            style="border: 1px solid black; border-radius: 10px" headers-class="custom-header-class"
            >

            </v-data-table>
        </div>
        <div class="pa-4 my-1" style="border: 1px solid gray; border-radius: 10px;">
            <h3>بیمه های مورد تائید بخش</h3>

            <!-- Combobox for selecting department -->
             <div class="w-50 d-flex">

                 <v-combobox class="w-50" variant="solo" v-model="selectedDepartment1" :items="departments" label="انتخاب بخش"></v-combobox>
                 <v-btn :disabled="selectedDepartment1 === null"
                 color="red-darken-4" class="mx-2 mt-3" @click="fetchInsurance">
                     نمایش
                    </v-btn>
                </div>
            <br>
            <!-- Display the fetched insurance data -->
            <v-list v-if="insurances.length" class="my-1" style="border: 1px solid gray; border-radius: 10px;">
                <v-list-item v-for="(insurance) in insurances">
                    {{ insurance.insurance === null ? 'پذیرش بدون بیمه' : insurance.insurance }}

                </v-list-item>
            </v-list>
        </div>
        <div class="pa-4 my-1" style="border: 1px solid gray; border-radius: 10px;">
            <h3>تغییر شیفت کاری پرستاران</h3>
                <v-row>
                    <v-col cols="12" sm="6">
                        <v-text-field class="" variant="solo" v-model="previousShift" label="شیفت فعلی(HH:mm:ss)" placeholder="00:00:00"
                            :error-messages="previousShiftError" @blur="validatePreviousShift"></v-text-field>
                    </v-col>
                    <v-col cols="12" sm="6">
                        <v-text-field variant="solo" v-model="newShift" label="شیفت جدید(HH:mm:ss)" placeholder="00:00:00"
                            :error-messages="newShiftError" @blur="validateNewShift"></v-text-field>
                    </v-col>
                </v-row>
                <v-btn color="red-darken-4" @click="updateShift">به‌روزرسانی</v-btn>
        </div>
        <div class="pa-4 my-1" style="border: 1px solid gray; border-radius: 10px;">
            <h3>بیماران تحت درمان پزشک متخصص</h3>
            <div class="d-flex w-50">

                <v-combobox class="w-50" variant="solo" v-model="selectedSpeciality" :items="specialityOptions" label="انتخاب تخصص"
                placeholder="Enter or select a speciality"></v-combobox>
                <v-btn :disabled="selectedSpeciality === null"
                @click="fetchPatients" class="mx-2 mt-3" color="red-darken-4">
                    نمایش
                </v-btn>
            </div>
            <div class="pa-3 w-50" style="border: 1px solid black; border-radius: 10px" v-if="patients.length">
                
                    <div v-for="(j) in patients">
                        {{ j.pname }}
                        
                    </div>
            </div>
        </div>
        <div class="pa-3 my-1" style="border: 1px solid black; border-radius: 10px">
            <h2>
                بیمارانی که بیمه ندارند:
            </h2>
            <v-list v-if="patientsInsurance.length" class="my-3">
                <v-list-item v-for="(j) in patientsInsurance">
                    {{ j.pname }} / {{ j.patient_ID }} / {{ j.illness }} / {{ j.room }}

                </v-list-item>
            </v-list>
        </div>
        <div class="pa-3 my-1" style="border: 1px solid black; border-radius: 10px">
             <h2>نمایش بیمارانی که نوبت گرفته اند اما هنوز درمان نشده اند:</h2>
            <v-list>
                <v-list-item-group v-if="patients1.length">
                    <v-list-item v-for="patient in patients1" :key="patient.patient_ID">
                            <v-list-item-title>آیدی بیمار: {{ patient.patient_ID }} / {{ patient.pname }}</v-list-item-title>
                    </v-list-item>
                </v-list-item-group>
                </v-list>
        </div>
    </v-container>
</template>
<script>
import axios from 'axios';
import { onMounted, ref } from 'vue';
import header_dash from '../headerdash/header_dash.vue';
export default {
    components: {
        header_dash
    },
    setup() {
        const header = [
            {
                title: 'کد نظام پزشکی',
                align: 'center',
                sortable: false,
                key: 'MC_NUM'
            },
            {
                title: 'نام',
                align: 'center',
                sortable: false,
                key: 'dname'
            }
        ]
        const illness = ref(""); // Input illness
        const nurseShifts = ref([]); // Stores the results
        const patientsInsurance = ref([]); // Stores the results
        const loading = ref(false); // Loading state
        const error = ref(null); // Error message

        const fetchNurseShifts = async () => {
            loading.value = true;
            error.value = null;
            nurseShifts.value = [];
            try {
                const response = await axios.post("http://localhost:3000/get_nurse_shifts", {
                    illness: illness.value,
                });
                nurseShifts.value = response.data.shifts;
            } catch (err) {
                if (err.response && err.response.status === 404) {
                    error.value = "هیچ شیفت پرستاری برای این بیماری یافت نشد!";
                } else {
                    error.value = "خطا ای رخ داده است، دوباره امتحان کنید.";
                }
            } finally {
                loading.value = false;
            }
        }
        const selectedDepartment = ref(null); // Selected department
        const departments = ref(["داخلی",
            "جراحی",
            "اطفال",
            "زنان و زایمان",
            "اورژانس"]); // List of departments
        const mcNums = ref([]); // Fetched MC_NUMs
        const error1 = ref(""); // Error message

        // Fetch MC_NUMs from the backend API
        const fetchMcNums = async () => {
            if (!selectedDepartment.value) {
                error1.value = "Please select a department.";
                return;
            }

            error1.value = ""; // Clear any previous error
            mcNums.value = []; // Clear previous results
            //   loading.value = true; // Set loading state

            try {
                const response = await axios.post("http://localhost:3000/get_mc_nums", {
                    department: selectedDepartment.value,
                });
                mcNums.value = response.data.mc_nums; // Set MC_NUM results
            } catch (err) {
                error1.value = "Error fetching data: " + (err.response?.data?.error || err.message);
            } finally {
                // loading.value = false; // Reset loading state
            }
        }
        const selectedDepartment1 = ref(null); // Currently selected department
        const insurances = ref([]); // Fetched insurance data
        // Fetch insurance data from the API
        const fetchInsurance = async () => {
            if (!selectedDepartment1.value) {
                return; // Do nothing if no department is selected
            }

            insurances.value = [];
            console.log(selectedDepartment1.value);

            try {
                const response = await axios.get("http://localhost:3000/insurance", {
                    params: { department: selectedDepartment1.value },
                });

                // Update insurance data
                insurances.value = response.data.insurance;
            } catch (err) {
                console.error(err);
                // error.value = "Failed to fetch insurance data.";
            } finally {
                // loading.value = false;
            }
        };
        const previousShift = ref(""); // Holds the previous shift value
        const newShift = ref(""); // Holds the new shift value

        const previousShiftError = ref(""); // Error message for the previous shift
        const newShiftError = ref(""); // Error message for the new shift

        // Regular expression to validate time in HH:mm:ss format
        const timeRegex = /^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/;

        // Validation for the previous shift
        const validatePreviousShift = () => {
            if (!timeRegex.test(previousShift.value)) {
                previousShiftError.value = "فرمت نامعتبر. استفاده از HH:mm:ss.";
            } else {
                previousShiftError.value = "";
            }
        };

        // Validation for the new shift
        const validateNewShift = () => {
            if (!timeRegex.test(newShift.value)) {
                newShiftError.value = "فرمت نامعتبر. استفاده از HH:mm:ss.";
            } else {
                newShiftError.value = "";
            }
        };

        // Method to update the shift by making an API call
        const updateShift = async () => {
            validatePreviousShift();
            validateNewShift();

            if (previousShiftError.value || newShiftError.value) {
                return;
            }

            try {
                const response = await fetch("http://localhost:3000/update_shift", {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        previousShift: previousShift.value,
                        newShift: newShift.value,
                    }),
                });

                if (!response.ok) {
                    throw new Error("Failed to update shift");
                }

                const result = await response.json();
                alert('تغییر اعمال شد.'); // Use a toast notification for better UX
            } catch (error) {
                console.error(error);
                alert("تغییر اعمال نشد");
            }
        };
        const selectedSpeciality = ref(null);

        // Options for the combobox (you can fetch this dynamically too)
        const specialityOptions = ref(['اطفال', 'بینایی', 'پوست', 'داخلی', 'زنان و زایمان', 'عمومی', 'غدد', 'قلب', 'گوش و حلق و بینی', 'مغز و اعصاب']);

        // Reactive state for patients data
        const patients = ref([]);

        // Function to fetch patients by speciality
        const fetchPatients = async () => {
            if (!selectedSpeciality.value) {
                patients.value = [];
                return;
            }

            try {
                // Construct the query URL with query parameters
                const response = await fetch(
                    `http://localhost:3000/patients_by_speciality?speciality=${encodeURIComponent(selectedSpeciality.value)}`
                );

                if (!response.ok) {
                    throw new Error("Failed to fetch patients");
                }

                const data = await response.json();
                patients.value = data;
            } catch (error) {
                console.error("Error fetching patients:", error);
                patients.value = [];
            }
        };
        const fetchPatientsWithoutInsurance = async () => {
            try {
                const response = await fetch("http://localhost:3000/patients_without_insurance");

                if (!response.ok) {
                    throw new Error("Failed to fetch patients");
                }

                // Parse and assign the data to the patients ref
                patientsInsurance.value = await response.json();
            } catch (error) {
                console.error("Error fetching patients:", error);
                patientsInsurance.value = [];
            }
        };
        const patients1 = ref([]); // Store list of patients

        // Fetch patients who are not in the service table
        const fetchPatientsNotInService = async () => {
            try {
                const response = await fetch('http://localhost:3000/patients_not_in_service');

                if (!response.ok) {
                    throw new Error("Failed to fetch patients");
                }

                const data = await response.json();
                patients1.value = data; // Assign fetched data to the patients array
            } catch (error) {
                console.error("Error fetching patients:", error);
                patients1.value = []; // Set to empty if there is an error
            }
        };
        onMounted(() => {
            fetchPatientsWithoutInsurance(),
                fetchPatientsNotInService()
        })
        return {
            illness,
            nurseShifts,
            loading,
            error,
            fetchNurseShifts,
            selectedDepartment,
            departments,
            mcNums,
            error1,
            fetchMcNums,
            departments,
            selectedDepartment1,
            insurances,
            fetchInsurance,
            previousShift,
            newShift,
            previousShiftError,
            newShiftError,
            validatePreviousShift,
            validateNewShift,
            updateShift,
            selectedSpeciality,
            specialityOptions,
            patients,
            fetchPatients,
            patientsInsurance,
            fetchPatientsWithoutInsurance,
            fetchPatientsNotInService,
            patients1,
            header,
        };
    }
}
</script>

<style scoped>
*{
    direction: rtl;
}
*>>>.v-data-table__th{
    background-color: #B71C1C;
    color: white;
}
</style>