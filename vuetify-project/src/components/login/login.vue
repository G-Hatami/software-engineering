<template>
  <v-container class="login-container  ma-0 " width="100%" fluid>
    <v-row class="d-flex flex-row">
      <v-col cols="12" md="12" class="d-flex justify-center align-center ">
        <div ref="iconArea" class="icon-area">
        </div>
        <img v-for="(icon, index) in icons" :key="index" :src="icon.src" :style="{
        position: 'absolute',
        top: `${icon.y}px`,
        left: `${icon.x}px`,
        width: `${icon.size}px`,
        height: `${icon.size}px`,
      }" alt="icon"/>
        <v-container class="form-container" width="40%">
          <v-card>
            <v-card-title>
              {{ !login_form ? 'ورود به سامانه' : 'ثبت نام' }}
            </v-card-title>
            <v-card-text v-if="!login_form">
              <v-text-field variant="solo" v-model="auth_ID" label="آیدی احراز هویت" required></v-text-field>
              <v-text-field variant="solo" v-model="password" label="رمز" type="password" required></v-text-field>
              <v-alert v-if="errorMessage" type="error" dismissible class="mt-3">
                {{ errorMessage }}
              </v-alert>
            </v-card-text>
            <v-card-text v-if="login_form">
              <div class="signup-form">
                <v-form ref="form" v-model="valid" lazy-validation>
                  <!-- Patient Name -->
                  <v-text-field variant="solo" v-model="formData.pname" label="نام و نام خانوادگی"
                                :rules="[rules.required]" outlined
                                required></v-text-field>

                  <!-- Illness -->
                  <v-text-field variant="solo" v-model="formData.illness" label="بیماری" :rules="[rules.required]"
                                outlined
                                required></v-text-field>

                  <!-- Insurance -->
                  <v-text-field variant="solo" v-model="formData.insurance" label="بیمه" outlined
                  ></v-text-field>

                  <!-- Phone Number -->
                  <v-text-field variant="solo" v-model="formData.pphone" label="شماره تماس"
                                :rules="[rules.required, rules.phone]"
                                outlined required></v-text-field>


                  <v-text-field variant="solo" v-model="pmail" label="ایمیل"
                                :rules="[rules.gmail]"
                                outlined required></v-text-field>

                  <!-- Password -->
                  <v-text-field variant="solo" v-model="formData.password" label="رمز" type="password"
                                :rules="[rules.required, rules.minPassword]" outlined required></v-text-field>

                  <!-- Signup Button -->
                  <v-btn block :disabled="!valid || loading" @click="submitSignup" color="red-darken-4" class="mt-4">
                    <v-icon>mdi-account-plus</v-icon>
                    ثبت نام
                  </v-btn>
                </v-form>
              </div>
            </v-card-text>
            <div class="pa-2">

              <v-btn v-if="!login_form" block :loading="loading" color="red-darken-4" @click="login">
                <v-icon>mdi-walk</v-icon>
                ورود
              </v-btn>

            </div>
            <div class="pa-2">

              <v-btn variant="text" block @click="changeForm">
                {{ !login_form ? 'آیا حساب کاربری ندارید؟ کلیک کنید' : 'حساب کاربری دارید' }}
              </v-btn>
            </div>
          </v-card>
        </v-container>

      </v-col>


    </v-row>
  </v-container>
</template>

<script>
import router from '@/router';
import axios from 'axios';
import {ref, reactive, onMounted, nextTick} from 'vue';


export default {
  name: 'LoginForm',
  setup() {
    const login_form = ref(false)
    const pmail = ref('')
    const changeForm = () => {
      login_form.value = !login_form.value
    }
    const formData = ref({
      pname: "",
      illness: "",
      insurance: "",
      pphone: "",
      password: "",
    });
    const auth_ID = ref(null);
    const password = ref(null);
    const loading = ref(false);
    const errorMessage = ref("");
    // Submit form function
    const login = async () => {
      errorMessage.value = ""; // Reset error message
      loading.value = true;
      try {
        // Send POST request to authenticate
        const response = await axios.post("http://localhost:3000/authenticate", {
          auth_ID: auth_ID.value,
          password: password.value,
        });
        // Check for successful response
        if (response.status === 200) {
          console.log(response.data.user);
          router.push(`/${response.data.user.user_type}?id=${auth_ID.value}`)
        }
      } catch (error) {
        // Handle error response
        if (error.response && error.response.data) {
          errorMessage.value = error.response.data.message; // Backend error message
        } else {
          errorMessage.value = "An unexpected error occurred."; // General error
        }
        console.error("Error during login:", error);
      } finally {
        loading.value = false; // Reset loading state
      }
    };
    const icons = ref([]);
    const iconCount = 100; // Number of icons
    const iconSize = 20; // Fixed size of icons
    const iconSrc = '/src/assets/medical.webp'; // Path to the image file
    const iconArea = ref(null)
    const generateIcons = () => {
      const container = iconArea.value;
      const width = container.clientWidth;
      const height = container.clientHeight;
      icons.value = Array.from({length: iconCount}, () => ({
        src: iconSrc,
        x: Math.random() * (width - iconSize),
        y: Math.random() * (height - iconSize),
        size: iconSize,
        dx: (Math.random() - 0.5) * 2,
        dy: (Math.random() - 0.5) * 2,
      }));
    };
    const animateIcons = () => {
      const container = iconArea.value;
      const width = container.clientWidth;
      const height = container.clientHeight;
      icons.value.forEach((icon) => {
        icon.x += icon.dx;
        icon.y += icon.dy;
        if (icon.x <= 0 || icon.x >= width - icon.size) {
          icon.dx *= -1;
        }
        if (icon.y <= 0 || icon.y >= height - icon.size) {
          icon.dy *= -1;
        }
      });
      requestAnimationFrame(animateIcons);
    };
    // Validation rules
    const rules = {
      gmail: v => /.+@gmail\.com$/.test(v) || "برای دریافت نام کاربری ایمیل بده!",
      required: (value) => !!value || "پر کردن این قسمت ضروری است.",
      phone: (value) =>
        /^[0-9]{10}$/.test(value) || "شماره تماس باید 10 رقمی باشد",
      minPassword: (value) =>
        value.length >= 8 || "رمز باید حداقل 8 کاراکتر داشته باشد.",
    };


    async function sendEmail() {
      try {
        const res = await axios.post("http://localhost:3000/send-email", {
          to: pmail.value,
          subject: "سامانه پزشکی",
          text: "با موفقیت ثبتنام شدید!",
        });
        console.log(res.data);
      } catch (err) {
        console.error("ایمیل ارسال نشد 😢", err);
      }
    }
    // Submit the signup form
    const submitSignup = async () => {
      try {
        loading.value = true;
        alert.value = {message: "", type: ""};
        // Send POST request to signup
        const response = await axios.post("http://localhost:3000/signup", formData.value);
        // Assuming response contains the auth_ID and message
        const {auth_ID, message} = response.data;
        // Set the alert with the auth_ID
        alert.value = {
          message: `نام کاربری: ${response.data.auth_ID}`,
          type: "success"
        };        // Clear the form after successful signup
        Object.keys(formData.value).forEach((key) => (formData.value[key] = ""));
        login_form.value = 0
        sendEmail()

      } catch (error) {
        console.error("Error during signup:", error);
        // Handle errors during signup
        alert.value = {
          message: error.response?.data?.error || "Failed to sign up. Please try again.",
          type: "error",
        };
      } finally {
        loading.value = false;
      }
    };
    onMounted(async () => {
      await nextTick();
      generateIcons()
      animateIcons()
    })
    return {
      icons,
      loading,
      errorMessage,
      login,
      auth_ID,
      password,
      login_form,
      changeForm,
      formData,
      rules,
      submitSignup,
      iconArea ,
      pmail
    };
  },
};
</script>

<style>
.login-container {
  display: flex;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
}

.background {
  z-index: 1;
  overflow: hidden;
}

.icon-area {
  position: absolute;
  width: 100%;
  height: 100vh;
  overflow: hidden;
  background-size: cover;
  background-position: center;
}

.form-container {
  z-index: 2;
  backdrop-filter: blur(5px);
}
</style>
