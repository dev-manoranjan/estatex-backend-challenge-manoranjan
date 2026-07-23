const { ApiError, sendAccountVerificationEmail } = require("../../utils");
const {
    findAllStudents,
    findStudentDetail,
    findStudentToSetStatus,
    addOrUpdateStudent,
    deleteStudentById,
} = require("./students-repository");
const { findUserById } = require("../../shared/repository");

const STUDENT_ROLE_ID = 3;

const checkStudentId = async (id) => {
    const user = await findUserById(id);
    if (!user || user.role_id !== STUDENT_ROLE_ID) {
        throw new ApiError(404, "Student not found");
    }
    return user;
};

const getAllStudents = async (payload) => {
    return findAllStudents(payload);
};

const getStudentDetail = async (id) => {
    await checkStudentId(id);

    const student = await findStudentDetail(id);
    if (!student) {
        throw new ApiError(404, "Student not found");
    }

    return student;
}

const addNewStudent = async (payload) => {
    const ADD_STUDENT_AND_EMAIL_SEND_SUCCESS = "Student added and verification email sent successfully.";
    const ADD_STUDENT_AND_BUT_EMAIL_SEND_FAIL = "Student added, but failed to send verification email.";
    try {
        const result = await addOrUpdateStudent(payload);
        if (!result.status) {
            const statusCode = result.message === "Email already exists" ? 409 : 500;
            throw new ApiError(statusCode, result.message);
        }

        try {
            await sendAccountVerificationEmail({ userId: result.userId, userEmail: payload.email });
            return { message: ADD_STUDENT_AND_EMAIL_SEND_SUCCESS };
        } catch (error) {
            return { message: ADD_STUDENT_AND_BUT_EMAIL_SEND_FAIL };
        }
    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }
        throw new ApiError(500, "Unable to add student");
    }
};

const updateStudent = async (payload) => {
    await checkStudentId(payload.userId);

    const result = await addOrUpdateStudent(payload);
    if (!result.status) {
        const statusCode = result.message === "Email already exists" ? 409 : 500;
        throw new ApiError(statusCode, result.message);
    }

    return { message: result.message };
};

const deleteStudent = async (id) => {
    await checkStudentId(id);

    const affectedRow = await deleteStudentById(id);
    if (affectedRow <= 0) {
        throw new ApiError(500, "Unable to delete student");
    }

    return { message: "Student deleted successfully" };
};

const setStudentStatus = async ({ userId, reviewerId, status }) => {
    await checkStudentId(userId);

    const affectedRow = await findStudentToSetStatus({ userId, reviewerId, status });
    if (affectedRow <= 0) {
        throw new ApiError(500, "Unable to disable student");
    }

    return { message: "Student status changed successfully" };
}

module.exports = {
    getAllStudents,
    getStudentDetail,
    addNewStudent,
    setStudentStatus,
    updateStudent,
    deleteStudent,
};
