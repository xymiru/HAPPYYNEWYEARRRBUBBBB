
/* =========================================
   PERMANENT POLAROID PHOTO STORAGE
   Uses IndexedDB to save photos after refresh
========================================= */

const PHOTO_DB_NAME = "BubNewYear2027";
const PHOTO_STORE_NAME = "polaroidPhotos";

function openPhotoDB() {
    return new Promise((resolve, reject) => {

        const request = indexedDB.open(PHOTO_DB_NAME, 1);

        request.onupgradeneeded = function(event) {

            const db = event.target.result;

            if (!db.objectStoreNames.contains(PHOTO_STORE_NAME)) {
                db.createObjectStore(PHOTO_STORE_NAME, {
                    keyPath: "id"
                });
            }

        };

        request.onsuccess = function() {
            resolve(request.result);
        };

        request.onerror = function() {
            reject(request.error);
        };

    });
}

// Save photo permanently in browser storage.
async function savePhoto(id, file) {

    const db = await openPhotoDB();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            PHOTO_STORE_NAME,
            "readwrite"
        );

        transaction.objectStore(PHOTO_STORE_NAME).put({
            id: id,
            image: file
        });

        transaction.oncomplete = () => {
            db.close();
            resolve();
        };

        transaction.onerror = () => {
            db.close();
            reject(transaction.error);
        };

    });

}

// Retrieve saved photo.
async function getPhoto(id) {

    const db = await openPhotoDB();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            PHOTO_STORE_NAME,
            "readonly"
        );

        const request = transaction
            .objectStore(PHOTO_STORE_NAME)
            .get(id);

        request.onsuccess = () => {
            db.close();
            resolve(request.result);
        };

        request.onerror = () => {
            db.close();
            reject(request.error);
        };

    });

}

// Delete saved photo.
async function deletePhoto(id) {

    const db = await openPhotoDB();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            PHOTO_STORE_NAME,
            "readwrite"
        );

        transaction.objectStore(PHOTO_STORE_NAME).delete(id);

        transaction.oncomplete = () => {
            db.close();
            resolve();
        };

        transaction.onerror = () => {
            db.close();
            reject(transaction.error);
        };

    });

}

// Display a saved or newly uploaded photo.
function displayPhoto(box, file) {

    const oldImage = box.querySelector("img");

    if (oldImage) {

        if (oldImage.src.startsWith("blob:")) {
            URL.revokeObjectURL(oldImage.src);
        }

        oldImage.remove();

    }

    const img = document.createElement("img");

    img.src = URL.createObjectURL(file);
    img.alt = "Our special memory";

    box.appendChild(img);

    let remove = box.querySelector(".remove");

    if (!remove) {

        remove = document.createElement("button");

        remove.className = "remove";
        remove.type = "button";
        remove.textContent = "×";
        remove.title = "Remove photo";

        remove.onclick = async function(e) {

            e.stopPropagation();

            const id = box.dataset.photoId;

            try {

                await deletePhoto(id);

                const photo = box.querySelector("img");

                if (photo) {
                    URL.revokeObjectURL(photo.src);
                    photo.remove();
                }

                remove.remove();

                box.querySelector("input").value = "";

            } catch (error) {

                console.error("Could not delete photo:", error);
                alert("Unable to remove the saved photo.");

            }

        };

        box.appendChild(remove);

    }

}

// Upload a new Polaroid photo.
function uploadPhoto(event, box) {

    event.stopPropagation();

    const input = box.querySelector("input");

    input.onchange = async function() {

        const file = input.files[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {

            alert("Please select an image file.");
            input.value = "";
            return;

        }

        try {

            const id = box.dataset.photoId;

            // Save the actual image file.
            await savePhoto(id, file);

            // Display the uploaded image.
            displayPhoto(box, file);

        } catch (error) {

            console.error("Photo saving error:", error);

            alert(
                "Unable to save your photo. " +
                "Please check your browser storage."
            );

        }

    };

    input.click();

}

// =========================================
// RESTORE PHOTOS WHEN PAGE LOADS
// =========================================

async function restorePhotos() {

    const photoBoxes = document.querySelectorAll(".photo");

    for (let i = 0; i < photoBoxes.length; i++) {

        const box = photoBoxes[i];

        // Give every Polaroid its own permanent ID.
        box.dataset.photoId = "bub-photo-" + (i + 1);

        try {

            const saved = await getPhoto(box.dataset.photoId);

            if (saved && saved.image) {

                displayPhoto(box, saved.image);

            }

        } catch (error) {

            console.error(
                "Could not restore photo:",
                error
            );

        }

    }

}

// Restore all saved pictures.
restorePhotos();

// =========================================
// CLEAN UP TEMPORARY IMAGE URLS
// =========================================

window.addEventListener("pagehide", function() {

    clearTimeout(musicTimer);

    document.querySelectorAll(".photo img").forEach(img => {

        if (img.src.startsWith("blob:")) {
            URL.revokeObjectURL(img.src);
        }

    });

    if (audioContext) {
        audioContext.close();
    }

});
