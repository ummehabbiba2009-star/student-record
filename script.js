const STORAGE_KEY = "studentRecordsApp";
const SCHOOL_NAME = "OFF THE SCHOOL";
const SUBJECT_FIELDS = [
  { label: "English", key: "english" },
  { label: "Math", key: "math" },
  { label: "Science", key: "science" },
  { label: "Social Studies", key: "socialStudies" },
  { label: "Urdu", key: "urdu" },
  { label: "Computer", key: "computer" },
];

function getData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return { students: [], marks: [] };

  try {
    return JSON.parse(raw);
  } catch (error) {
    console.error("Failed to parse saved records", error);
    return { students: [], marks: [] };
  }
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getNextStudentId(data) {
  if (!data.students.length) return 1;
  return Math.max(...data.students.map((student) => student.id)) + 1;
}

function getNextMarkId(data) {
  if (!data.marks.length) return 1;
  return Math.max(...data.marks.map((mark) => mark.id)) + 1;
}

function renderHomeStats() {
  const studentCount = document.getElementById("studentCount");
  const classCount = document.getElementById("classCount");

  if (!studentCount || !classCount) return;

  const data = getData();
  const classes = [...new Set(data.students.map((student) => student.class))];

  studentCount.textContent = data.students.length;
  classCount.textContent = classes.length;
}

function populateClassFilter() {
  const classFilter = document.getElementById("classFilter");
  if (!classFilter) return;

  const data = getData();
  const classes = [...new Set(data.students.map((student) => student.class))].sort((a, b) => a - b);

  classFilter.innerHTML = '<option value="">All Classes</option>';
  classes.forEach((className) => {
    const option = document.createElement("option");
    option.value = className;
    option.textContent = `Class ${className}`;
    classFilter.appendChild(option);
  });
}

function getResultStatus(marks) {
  const average = marks.reduce((sum, mark) => sum + mark, 0) / marks.length;

  if (average >= 45) {
    return { label: "A Grade", className: "result-pass" };
  }

  if (average >= 25) {
    return { label: "Pass", className: "result-pass" };
  }

  return { label: "Fail", className: "result-fail" };
}

function renderStudentList() {
  const recordsBody = document.getElementById("recordsBody");
  const searchInput = document.getElementById("searchInput");
  const classFilter = document.getElementById("classFilter");

  if (!recordsBody) return;

  const data = getData();
  const searchTerm = (searchInput?.value || "").trim().toLowerCase();
  const selectedClass = classFilter?.value || "";

  const filteredStudents = data.students.filter((student) => {
    const matchesName = student.name.toLowerCase().includes(searchTerm);
    const matchesClass = !selectedClass || String(student.class) === selectedClass;
    return matchesName && matchesClass;
  });

  if (!filteredStudents.length) {
    recordsBody.innerHTML = '<tr><td colspan="5">No matching student records found.</td></tr>';
    return;
  }

  recordsBody.innerHTML = filteredStudents
    .map((student) => {
      const marks = data.marks.filter((mark) => mark.student_id === student.id);
      const markValues = marks.map((mark) => mark.obtained_marks);
      const markText = marks.length
        ? marks.map((mark) => `${mark.subject_name}: ${mark.obtained_marks}`).join(" • ")
        : "No marks added";
      const result = getResultStatus(markValues);

      return `
        <tr>
          <td>${student.name}</td>
          <td>${student.roll_number}</td>
          <td>${student.class}</td>
          <td>${markText}</td>
          <td class="${result.className}">${result.label}</td>
        </tr>
      `;
    })
    .join("");
}

function handleStudentForm(event) {
  event.preventDefault();

  const form = document.getElementById("studentForm");
  const message = document.getElementById("formMessage");

  if (!form || !message) return;

  const name = document.getElementById("name").value.trim();
  const rollNumber = document.getElementById("rollNumber").value.trim();
  const classLevel = document.getElementById("classLevel").value;

  if (!name || !rollNumber || !classLevel) {
    message.textContent = "Please fill in the student details.";
    message.className = "message error";
    return;
  }

  const markValues = {};
  const numericMarks = [];
  for (const field of SUBJECT_FIELDS) {
    const input = document.getElementById(field.key);
    const value = Number(input.value);

    if (!input.value || Number.isNaN(value) || value < 0 || value > 50) {
      message.textContent = "Each subject mark must be a number from 0 to 50.";
      message.className = "message error";
      return;
    }

    markValues[field.key] = value;
    numericMarks.push(value);
  }

  const averageMarks = numericMarks.reduce((sum, mark) => sum + mark, 0) / numericMarks.length;
  let resultStatus = "Fail";

  if (averageMarks >= 45) {
    resultStatus = "A Grade";
  } else if (averageMarks >= 25) {
    resultStatus = "Pass";
  }

  const data = getData();
  const newStudent = {
    id: getNextStudentId(data),
    name,
    roll_number: rollNumber,
    class: Number(classLevel),
  };

  data.students.push(newStudent);

  SUBJECT_FIELDS.forEach((field) => {
    data.marks.push({
      id: getNextMarkId(data),
      student_id: newStudent.id,
      subject_name: field.label,
      obtained_marks: Number(markValues[field.key]),
    });
  });

  saveData(data);
  form.reset();
  message.textContent = `${SCHOOL_NAME}: Student record saved successfully! Result ${resultStatus} (average ${averageMarks.toFixed(1)}/50).`;
  message.className = "message success";

  setTimeout(() => {
    message.textContent = "";
    message.className = "message";
  }, 3000);
}

if (document.getElementById("studentForm")) {
  document.getElementById("studentForm").addEventListener("submit", handleStudentForm);
}

if (document.getElementById("recordsBody")) {
  populateClassFilter();
  renderStudentList();

  document.getElementById("searchInput")?.addEventListener("input", renderStudentList);
  document.getElementById("classFilter")?.addEventListener("change", renderStudentList);
}

renderHomeStats();
