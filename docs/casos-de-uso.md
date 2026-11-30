# Casos de Uso - ArteAcademia

## 1. Registro de Usuario Nuevo

**Actor:** Visitante no registrado
**Precondición:** No tener cuenta
**Flujo:**
1. El usuario accede a la página de registro
2. Ingresa nombre, email y contraseña
3. El sistema valida los datos
4. El sistema hashea la contraseña
5. El sistema crea el usuario con rol "estudiante" y membresía "básica"
6. El sistema inicia sesión automáticamente
7. El usuario es redirigido al panel de estudiante

**Postcondición:** Usuario registrado con sesión activa

---

## 2. Inscripción a Curso Gratuito

**Actor:** Estudiante autenticado
**Precondición:** Tener sesión activa, curso gratuito
**Flujo:**
1. El estudiante navega al catálogo de cursos
2. Selecciona un curso gratuito
3. Hace clic en "Inscribirse Ahora"
4. El sistema verifica que no esté ya inscrito
5. El sistema crea la inscripción
6. El estudiante es redirigido a "Mis Cursos"

**Postcondición:** Estudiante inscrito en el curso

---

## 3. Inscripción a Curso de Pago

**Actor:** Estudiante autenticado
**Precondición:** Tener sesión activo, curso con precio
**Flujo:**
1. El estudiante selecciona un curso de pago
2. Hace clic en "Inscribirse Ahora"
3. El sistema redirige al checkout
4. El estudiante elige método de pago
5. Completa los datos de pago
6. El sistema crea el pago en estado "pendiente"
7. El sistema aprueba el pago (simulación)
8. El sistema crea la inscripción automáticamente
9. El estudiante es redirigido a "Mis Cursos"

**Postcondición:** Pago procesado, estudiante inscrito

---

## 4. Visualización de Clase

**Actor:** Estudiante inscrito
**Precondición:** Estar inscrito en el curso
**Flujo:**
1. El estudiante accede a "Mis Cursos"
2. Selecciona un curso y hace clic en "Continuar"
3. El sistema muestra la sidebar con módulos y clases
4. El estudiante selecciona una clase
5. El sistema muestra el contenido según el tipo:
   - Video: Reproductor embebido
   - PDF: Visor y descarga
   - Evaluación: Formulario
6. El estudiante completa la clase
7. Hace clic en "Marcar como Completada"
8. El sistema actualiza el progreso

**Postcondición:** Clase marcada como completada

---

## 5. Generación de Certificado

**Actor:** Estudiante inscrito
**Precondición:** Haber completado el 100% del curso
**Flujo:**
1. El estudiante completa la última clase del curso
2. El sistema detecta que el progreso es 100%
3. El sistema genera automáticamente un certificado
4. El certificado tiene un código único (CERT-XXXXXXXX)
5. El estudiante puede verlo en "Certificados"
6. Cualquier persona puede verificar el código

**Postcondición:** Certificado generado y verificable

---

## 6. Creación de Curso (Admin/Profesor)

**Actor:** Admin o Profesor
**Precondición:** Sesión activa con rol adecuado
**Flujo:**
1. El admin accede a "Gestión de Cursos"
2. Hace clic en "Nuevo Curso"
3. Completa título, descripción, categoría y precio
4. El sistema crea el curso
5. El admin puede agregar módulos y clases
6. Cada clase puede tener fecha de disponibilidad
7. El curso aparece en el catálogo público

**Postcondición:** Curso creado y visible

---

## 7. Gestión de Usuarios (Admin)

**Actor:** Administrador
**Precondición:** Sesión de admin
**Flujo:**
1. El admin accede a "Gestión de Usuarios"
2. Ve la lista de todos los usuarios
3. Puede cambiar rol de un usuario
4. Puede cambiar membresía de un usuario
5. Puede eliminar un usuario

**Postcondición:** Usuario modificado o eliminado

---

## 8. Verificación de Certificado

**Actor:** Cualquier visitante
**Precondición:** Tener un código de certificado
**Flujo:**
1. El visitante accede a la página de certificados
2. Ingresa el código en el campo de verificación
3. Hace clic en "Verificar"
4. El sistema busca el certificado por código
5. Muestra: nombre del alumno, curso, fecha de emisión
6. Indica si es válido o no

**Postcondición:** Certificado verificado

---

## 9. Planificación de Clases (Admin/Profesor)

**Actor:** Admin o Profesor
**Precondición:** Curso creado con clases
**Flujo:**
1. El admin selecciona un curso
2. Accede a la sección de calendario
3. Ve las clases programadas en vista mensual
4. Puede asignar fecha y hora a cada clase
5. Puede cambiar estado: programada, en curso, finalizada, cancelada
6. Los estudiantes ven las clases en su calendario personal

**Postcondición:** Clases programadas con fechas

---

## 10. Participación en Foro

**Actor:** Estudiante inscrito
**Precondición:** Estar inscrito en el curso
**Flujo:**
1. El estudiante accede al foro del curso
2. Puede ver los hilos existentes
3. Puede crear un nuevo hilo con título y mensaje
4. Puede responder a hilos existentes
5. El admin puede eliminar publicaciones

**Postcondición:** Publicación creada o respondida