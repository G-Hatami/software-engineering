<template>
    <header_dash />
    <v-container class="mt-12">
        <div class="pa-4 my-1" style="border: 1px solid gray; border-radius: 10px;">
            <h3>دریافت نوبت براساس تخصص</h3>
            <div class="d-flex w-50">
                <v-combobox class="w-50" variant="solo" label="انتخاب تخصص"
                    :items="['اطفال', 'بینایی', 'پوست', 'داخلی', 'زنان و زایمان', 'عمومی', 'غدد', 'قلب', 'گوش و حلق و بینی', 'مغز و اعصاب']"
                    v-model="selectedSpeciality"></v-combobox>
                <v-btn :disabled="selectedSpeciality === null" class="mt-2 mx-5" color="red-darken-4"
                    @click="fetchDoctors(selectedSpeciality)">
                    نمایش پزشکان
                </v-btn>
            </div>
            <v-list
            class="w-50"
            >
                <v-list-item v-for="doctor in doctors" :key="doctor.Dr_ID" @click="confirmAppointment(doctor)">
                    <v-list-item-content>
                        <v-list-item-title>{{ doctor.dname }}</v-list-item-title>
                        <v-list-item-subtitle>آیدی پزشک: {{ doctor.Dr_ID }}</v-list-item-subtitle>
                    </v-list-item-content>
                </v-list-item>
            </v-list>
        </div>
        <div v-if="high_payment_list" class="pa-4 my-1" style="border: 1px solid gray; border-radius: 10px;">
            <h3>

                نام دکتر با بالاترین هزینه ویزیت:
            </h3>
            <div class="pa-3 w-50" style="border: 1px solid black; border-radius: 10px">

                {{ high_payment_list.dname }} /
                هزینه ویزیت:
                <span style="color: #B71C1C;">

                    {{ high_payment_list.fee }}
                </span>

            </div>
        </div>
        <div class="pa-4 my-1" style="border: 1px solid gray; border-radius: 10px;">
            <h3>نمایش پزشکان متخصص</h3>
            <div class="d-flex w-50">

                <v-combobox class="w-50" variant="solo" label="انتخاب تخصص"
                    :items="['اطفال', 'بینایی', 'پوست', 'داخلی', 'زنان و زایمان', 'عمومی', 'غدد', 'قلب', 'گوش و حلق و بینی', 'مغز و اعصاب']"
                    v-model="speciality"></v-combobox>
                <v-btn :disabled="speciality === null" class="mt-2 mx-5" color="red-darken-4"
                    @click="fetchDoctorsBySpeciality(speciality)">
                    نمایش پزشکان
                </v-btn>
            </div>
            <div v-for="j in doctor_sp_list">
                {{ j.dname }}
            </div>
        </div>
        <br>
        <div class="pa-4 my-1" style="border: 1px solid gray; border-radius: 10px;">
            <h3>پزشکان بدون تخصص:</h3>
            <div v-for="i in doctor_wo_speciality" class="pa-3 w-50"
                style="border: 1px solid black; border-radius: 10px">
                {{ i.dname }}
            </div>
        </div>
        <div class="pa-4 my-1" style="border: 1px solid gray; border-radius: 10px;">
            <h3>پزشکان با بالاترین هزینه ویزیت بر اساس تخصص</h3>
            <div class="pa-3 d-flex w-50">
                <v-combobox variant="solo" label="انتخاب تخصص"
                    :items="['اطفال', 'بینایی', 'پوست', 'داخلی', 'زنان و زایمان', 'عمومی', 'غدد', 'قلب', 'گوش و حلق و بینی', 'مغز و اعصاب']"
                    v-model="max_speciality"></v-combobox>
                <v-btn :disabled="max_speciality === null" class="mt-2 mx-5" color="red-darken-4"
                    @click="max_fee_by_speciality(max_speciality)">
                    نمایش پزشکان
                </v-btn>

            </div>
            <v-data-table v-if="doctor_max_speciality.length !== 0" :headers="header" :items="doctor_max_speciality"
                style="border: 1px solid black; border-radius: 10px">

            </v-data-table>
        </div>
    </v-container>
</template>
<script>
import axios from 'axios';
import { onMounted, ref } from 'vue';
import header_dash from '../headerdash/header_dash.vue';
import router from '@/router';
export default {
    components: {
        header_dash
    },
    setup() {
        const high_payment_list = ref(null)
        const max_speciality = ref(null)
        const speciality = ref(null)
        const header = [
            {
                title: 'نام',
                align: 'center',
                sortable: false,
                key: 'dname'
            },
            {
                title: 'هزینه ویزیت',
                align: 'center',
                sortable: false,
                key: 'MaxFee'
            }
        ]
        const high_payment = () => {
            axios.get(`http://localhost:3000/highest_fee_doctor`)
                .then((res) => {
                    high_payment_list.value = res.data
                })
                .catch((err) => {
                    console.log(err);
                })

        }
        const fetchDoctorsBySpeciality = (speciality_input) => {
            axios.get(`http://localhost:3000/doctors_by_speciality`, {
                params: {
                    speciality: speciality_input
                }
            })
                .then((res) => {


                    doctor_sp_list.value = res.data;
                })
                .catch((err) => {
                    console.error('Error fetching doctors:', err);
                });
        };
        const max_fee_by_speciality = (speciality_input) => {
            axios.get(`http://localhost:3000/doctors_max_fee_by_speciality`, {
                params: {
                    speciality: speciality_input
                }
            })
                .then((res) => {


                    doctor_max_speciality.value = res.data;
                })
                .catch((err) => {
                    console.error('Error fetching doctors:', err);
                });
        };

        const doctor_sp_list = ref([])
        const doctor_wo_speciality = ref([])
        const doctor_max_speciality = ref([])
        const doctor_wo_sp = () => {
            axios.get(`http://localhost:3000/doctors_without_speciality`)
                .then((res) => {
                    doctor_wo_speciality.value = res.data
                })
                .catch((err) => {
                    console.log(err);
                })

        }
        const selectedSpeciality = ref(null);
        const doctors = ref([]);
        const selectedDoctor = ref(null);
        const alertMessage = ref("");
        //finding a doctor based on speciality to make an appointment
        const fetchDoctors = async () => {
            if (!selectedSpeciality.value) {
                doctors.value = [];
                return;
            }

            try {
                const response = await axios.get(
                    `http://localhost:3000/doctors/`,{
                        params: {
                    speciality: selectedSpeciality.value
                }
                    }
                );
                doctors.value = response.data;
            } catch (error) {
                console.error("Error fetching doctors:", error);
                alertMessage.value = "Failed to fetch doctors. Please try again.";
            }
        };
        const confirmAppointment = async (id) => {
            console.log(id);
           

            try {
                // Replace with actual auth_ID from user session
                const auth_ID = router.currentRoute.value.query.id; // Example logged-in auth_ID
                const response = await axios.post("http://localhost:3000/appointment", {
                    auth_ID: auth_ID,
                    doctor_ID: id.Dr_ID,
                });
                alert('نوبت با موفقیت ثبت شد!')
                alertMessage.value = response.data.message || "Appointment confirmed!";
                selectedDoctor.value = null; // Clear selection after confirmation
            } catch (error) {
                console.error("Error setting appointment:", error);
                alertMessage.value = "Failed to set appointment. Please try again.";
            }
        };
        onMounted(() => {
            high_payment(),
                doctor_wo_sp()
        })
        return {
            high_payment_list,
            high_payment,
            fetchDoctorsBySpeciality,
            doctor_sp_list,
            doctor_wo_sp,
            doctor_wo_speciality,
            max_fee_by_speciality,
            doctor_max_speciality,
            max_speciality,
            header,
            speciality,
            max_speciality,
            selectedSpeciality,
            doctors,
            selectedDoctor,
            alertMessage,
            fetchDoctors,
            confirmAppointment,


        }
    }
}
</script>
<style scoped>
*>>>.v-data-table__th {
    background-color: #B71C1C;
    color: white;
}
</style>