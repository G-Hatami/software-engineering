<template>
    <header_dash/>
    <v-container class="mt-12">
        <div class="pa-4 my-1" style="border: 1px solid gray; border-radius: 10px;">

            <h3>
                تخفیف هزینه ویزیت پزشکان متخصص </h3>
            <h5 :style="{ fontStyle: 'italic' }">
                مبلغ 50 هزار تومان برای ویزیت های بالای 250 هزار تومان و مبلغ 20 هزار تومان برای ویزیت های زیر 250 هزار
                تومان
            </h5>
            <v-btn class="mt-2 mx-5" color="red-darken-4" @click="discounted_fees">
                اعمال تخفیف
            </v-btn>
        </div>
        <div class="pa-4 my-1" style="border: 1px solid gray; border-radius: 10px;">

            <h3>
                افزایش هزینه اعمال شود؟
            </h3>
            <h5 :style="{ fontStyle: 'italic' }">
                مبلغ 50 هزار تومان به ویزیت های زیر 250 هزار تومان و مبلغ 20 هزار تومان به ویزیت های بالای 250 هزار
                تومان
            </h5>
            <v-btn class="mt-2 mx-5" color="red-darken-4" @click="increase_fee">
                افزایش هزینه
            </v-btn>
        </div>
        <div class="pa-4 my-1" style="border: 1px solid gray; border-radius: 10px;">
            <h3>
                پزشکانی که هیچ بیماری تحت درمان ندارند:
            </h3>
            <v-data-table :headers="header" :items="doctor_list_wo_treatment" hover
                style="border: 1px solid black; border-radius: 10px" headers-class="custom-header-class">

            </v-data-table>
        </div>
        <br>
        <div>
            <h3>بیماران بستری شده به همراه پرستاران مربوطه</h3>
            <div class="d-flex w-50">

                <v-text-field variant="solo" v-model="room_number" label="شماره اتاق" :error-messages="error">

                </v-text-field>
                <v-btn color="red-darken-4" class="mx-2 mt-3" @click="get_room_patient_and_service(room_number)">
                    نمایش
                </v-btn>
            </div>
            <v-data-table v-if="patient_nurse.length !== 0" :headers="cnd_header" :items="patient_nurse"
                style="border: 1px solid black; border-radius: 10px">

            </v-data-table>
        </div>
        <br>
        <div class="pa-3 my-1" style="border: 1px solid black; border-radius: 10px">
            <h3>بیمارانی که خدمات از بیش از یک پرستار دریافت کرده اند</h3>
            <div v-for="j in patient_w_multi_nurse" class="my-3">
                نام بیمار: {{ j.pname }}
                <br>
                تعداد پرستاران: {{ j.NurseCount }}
            </div>
        </div>
    </v-container>
</template>

<script>
import router from '@/router';
import axios from 'axios';
import { onMounted, ref } from 'vue';
import header_dash from '../headerdash/header_dash.vue';

export default {
    components: {
        header_dash
    },
    setup() {
        const room_number = ref(null)
        const error = ref(null); // Error message

        const header = [
            {
                title: 'آیدی پزشک',
                align: 'center',
                sortable: false,
                key: 'Dr_ID'
            },
            {
                title: 'نام',
                align: 'center',
                sortable: false,
                key: 'dname'
            }
        ]
        const cnd_header = [
            {
                title: 'نام بیمار',
                align: 'center',
                sortable: false,
                key: 'pname'
            },
            {
                title: 'نام پرستار',
                align: 'center',
                sortable: false,
                key: 'nname'
            }
        ]
        const patient_nurse = ref([])
        const patient_w_multi_nurse = ref([])
        const doctor_list_wo_treatment = ref([])
        const discounted_fees = () => {
            const id = router.currentRoute.value.query.id
            axios.put(`http://localhost:3000/get_discounted_fee/${id}`)
                .then((res) => {
                    console.log(res);
                    alert('تخفیف با موفقیت اعمال شد.')
                })
                .catch((err) => {
                    console.log(err);

                })
        }
        const increase_fee = () => {
            const id = router.currentRoute.value.query.id
            axios.put(`http://localhost:3000/increase_fee/${id}`)
                .then((res) => {
                    console.log(res);
                    alert('افزایش هزینه با موفقیت اعمال شد.')
                })
                .catch((err) => {
                    console.log(err);

                })
        }
        const list_wo_treatment = () => {
            const id = router.currentRoute.value.query.id
            axios.get(`http://localhost:3000/doctors_without_treatments`)
                .then((res) => {
                    console.log(res);
                    doctor_list_wo_treatment.value = res.data
                })
                .catch((err) => {
                    console.log(err);

                })
        }
        const get_room_patient_and_service = async (num) => {
       
            try {
                const response = await axios.get(`http://localhost:3000/patients_in_room`, {
                    params: {
                        room: num,
                    },
                });
                console.log(response);
                patient_nurse.value = response.data;
            } catch (err) {
                if (err.response && err.response.status === 404) {
                    error.value = "هیچ بیمار در این اتاق پیدا نشد!"; // Customize error message
                } else {
                    error.value = "خطا ای رخ داده است، دوباره امتحان کنید."; // Default error message
                }
            } finally {
                
            }
        }
        const patient_w_nurses = () => {
            axios.get(`http://localhost:3000/patients_with_multiple_nurses`)
                .then((res) => {
                    console.log(res);
                    patient_w_multi_nurse.value = res.data
                })
                .catch((err) => {
                    console.log(err);

                })
        }

        onMounted(() => {
            list_wo_treatment(),
                patient_w_nurses()
        })
        return {
            discounted_fees,
            increase_fee,
            doctor_list_wo_treatment,
            header,
            room_number,
            get_room_patient_and_service,
            cnd_header,
            patient_nurse,
            patient_w_nurses,
            patient_w_multi_nurse,
            error,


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