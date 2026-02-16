function login(){

    const usuario = document.getElementById("usuario").value;
    const password = document.getElementById("password").value;

    // Usuario demo (puedes cambiarlo)
    if(usuario === "Josue" && password === "1234"){
        localStorage.setItem("auth","true");
        window.location.href="index.html";
    }else{
        alert("Credenciales incorrectas");
    }
}
