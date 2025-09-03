<template>
<div>
    <v-toolbar density="comfortable" title="سامانه پزشکی" 
    style="position: fixed; z-index: 5;" color="red-darken-4"
    >
    <div>
        <v-btn icon="mdi-logout" @click="logout"></v-btn>
    </div>
</v-toolbar>
</div>
</template>
<script>
import router from '@/router';


export default{
    setup(){
        const logout = ()=>{
            router.push('/')
        }
        return{
            logout,
        }
    }
}
</script>
<style scoped>

</style>