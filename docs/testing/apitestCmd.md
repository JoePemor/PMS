# On Git bash

**test for healthchecker api:**

```cmd
curl http://localhost:8000/api/v1/healthcheck
```

`api response`:

```json
{"statusCode":200,"data":{"message":"server still up and running"},"message":"success","success":tru
e}
```

**test for auth/register:**

```cmd
 curl -X POST http://localhost:8000/api/v1/auth/register   -H "Content-Type: application/json"   -d '{"username":"Person two","email":"psps2@example.com","password":"paesword123", "phoneNumber":"09190477876"}'
```

`api response`:

```json
{"statusCode":201,"data":{"User":{"_id":"6ac107ec38e690e3a7bb2a55","avatar":{"url":"https://placehol
d.co/200x200","localpath":"","_id":"6ac107ec38e690e3a7bb2a54"},"username":"testuser","email":"testus
er247@example.com","phoneNumber":9170876876,"isEmailVerified":false,"createdAt":"2026-10-03T13:49:32
.199Z","updatedAt":"2026-10-03T13:49:32.999Z","__v":0}},"message":"user successfully registered to d
atabase","success":true}
```

**test for auth/login**

```cmd
 curl -i -v -X POST http://localhost:8000/api/v1/auth/login   -H "Content-Type: application/json"   -d '{"username":"Person two","email":"psps2@example.com","password":"paesword123", "phoneNumber":"09190477876"}'

 |--------------------------------------|

  curl -i -c cookies.txt http://localhost:8000/api/v1/auth/login -H "Content-Type: application/json" -d '{"username":"joe ld","email":"ldjoe3998@gmail.com","password":"GodisGood247"}'

```

`api response`:

```json
{"statusCode":200,"data":{"user":{"_id":"6aba6cb6236f77352f55dd26","avatar":{"url":"https://placehol
d.co/200x200","localpath":"","_id":"6aba6cb6236f77352f55dd25"},"username":"joe ld","email":"ldjoe399
8@gmail.com","phoneNumber":9160070583,"isEmailVerified":false,"createdAt":"2026-09-28T13:33:42.379Z"
,"updatedAt":"2026-10-03T12:57:34.845Z","__v":0}},"message":"user Successfully login","success":true
}
```

**test for auth/logout**

```cmd
curl -i -v -X POST http://localhost:8000/api/v1/auth/logout -H "Cookie: accessToken=YOUR_ACCESS_TOKEN; refreshToken=YOUR_REFRESH_TOKEN"
|-------------------------------------------|

 curl -i -v -b cookies.txt -X POST http://localhost:8000/api/v1/auth/logout

```

`api response`:

```json
{"statusCode":200,"data":{"User":{"_id":"6aba6cb6236f77352f55dd26","avatar":{"url":"https://placehol
d.co/200x200","localpath":"","_id":"6aba6cb6236f77352f55dd25"},"username":"joe ld","email":"ldjoe399
8@gmail.com","phoneNumber":9160070583,"isEmailVerified":false,"createdAt":"2026-09-28T13:33:42.379Z"
,"updatedAt":"2026-10-03T13:43:21.101Z","__v":0}},"message":"User Successfully logged out","success"
:true}* Connection #0 to host localhost:8000 left intact
```

**test for auth/current-user**

```cmd
curl -i -v -X POST http://localhost:8000/api/v1/auth/current-user -H "Cookie: accessToken=YOUR_ACCESS_TOKEN; refreshToken=YOUR_REFRESH_TOKEN"
|-------------------------------------------|

 curl -i -v -b cookies.txt http://localhost:8000/api/v1/auth/current-user
```

`api response`:

```json
{"statusCode":200,"data":{"_id":"6aba6cb6236f77352f55dd26","avatar":{"url":"https://placehold.co/200
x200","localpath":"","_id":"6aba6cb6236f77352f55dd25"},"username":"joe ld","email":"ldjoe3998@gmail.
com","phoneNumber":9160070583,"isEmailVerified":false,"createdAt":"2026-09-28T13:33:42.379Z","update
dAt":"2026-10-03T13:30:07.541Z","__v":0},"message":"request successful","success":true}
```

**test for auth/resend-email-verification**

```cmd
curl -i -b cookies.txt http://localhost:8000/api/v1/auth/resend-email-verification
```

`api response`:

```json
{
  "statusCode": 200,
  "data": {},
  "message": "Email successfully resend to user",
  "success": true
}
```

**test for auth/verify-email/:verificationToken**

```cmd
curl -i -v http://localhost:8000/api/v1/auth/verify-email/d8c950a69c086cedfb5cb5eb8fedca84bf3c85da3bf9b7d6e4d117
```

`api response`:

```json
{
  "statusCode": 200,
  "data": {
    "isEmailVerified": true
  },
  "message": "email verification successful",
  "success": true
}
```

**test for auth/change-password**

```cmd
curl -i -b cookies.txt http://localhost:8000/api/v1/auth/change-password -H "Content-Type: application/json" -d '{"oldPassword":"testApi1234","newPassword":"testUser1234"}'
```

`api response`:

```json
{
  "statusCode": 200,
  "data": {},
  "message": "password Successfully save",
  "success": true
}
```

**test for auth/refresh-token**

```cmd
$ curl -i -b cookies.txt -X POST http://localhost:8000/api/v1/auth/refresh-token
```

`api response`:

```json
{
  "statusCode": 200,
  "data": {},
  "message": "access token succefully refreshed",
  "success": true
}
```

**test for auth/forgot-password**

```cmd
$ curl -X POST http://localhost:8000/api/v1/auth/forgot-password -H "Content-Type: application/json" -d '{"email":"testUser247@example.com"}'
```

`api response`:

```json
{
  "statusCode": 200,
  "data": {},
  "message": "reset password request email sent to user",
  "success": true
}
```

**test for auth/reset-password/:resetToken**

```cmd
curl -X POST http://localhost:8000/api/v1/auth/reset-password/f6afc4884c7694df6f41b4669f469a9909bd4c3c6774ccb121e7ff -H "Content-Type: application/json" -d '{"newPassword":"testUnit123"}'
```

`api response`:

```json
{
  "statusCode": 200,
  "data": {},
  "message": "password Successfully reset",
  "success": true
}
```

## project Controllers

**test for Post projects/**

```cmd
curl -i -b cookies.txt -c cookies.txt -X POST "http://localhost:8000/api/v1/projects/" -H "Content-Type: application/json" -d '{"name":"Test Project","description":"Testing Project Camp API routes"}'
```

`api response`:

```json
{"statusCode":201,"data":{"project":{"name":"Test Project","description":"Testing Project Camp API r
outes","createdBy":"6aba6cb6236f77352f55dd26","_id":"6b01d1ae135e26f8ee7dd418","createdAt":"2026-11-
21T17:15:26.837Z","updatedAt":"2026-11-21T17:15:26.837Z","__v":0},"projectMember":{"user":"6aba6cb62
36f77352f55dd26","project":"6b01d1ae135e26f8ee7dd418","role":"admin","_id":"6b01d1af135e26f8ee7dd419
","createdAt":"2026-11-21T17:15:27.340Z","updatedAt":"2026-11-21T17:15:27.340Z","__v":0}},"message":
"project successfully created at Sat Nov 21 2026 18:15:27 GMT+0100 (West Africa Time)","success":tru
e}
```

**test for Get projects/**

```cmd
curl -i -b cookies.txt "http://localhost:8000/api/v1/projects/"
```

`api response`:

```json
{"statusCode":200,"data":{"project":[{"role":"admin","projects":{"_id":"6b01d1ae135e26f8ee7dd418","n
ame":"Test Project","description":"Testing Project Camp API routes","createdBy":"6aba6cb6236f77352f5
5dd26","createdAt":"2026-11-21T17:15:26.837Z","members":1}}]},"message":"projects successfully fetch
ed at Sat Nov 21 2026 18:20:37 GMT+0100 (West Africa Time)","success":true}
```

**test for Get projects/:projectId**

```cmd
curl -i -b cookies.txt "http://localhost:8000/api/v1/projects/6b01d1ae135e26f8ee7dd418"
```

`api response`:

```json
{"statusCode":200,"data":{"project":{"_id":"6b01d1ae135e26f8ee7dd418","name":"Test Project","descrip
tion":"Testing Project Camp API routes","createdBy":"6aba6cb6236f77352f55dd26","createdAt":"2026-11-
21T17:15:26.837Z","updatedAt":"2026-11-21T17:15:26.837Z","__v":0}},"message":"projects successfully
fetched at Sat Nov 21 2026 18:51:58 GMT+0100 (West Africa Time)","success":true}
```

**test for Put projects/:projectId**

```cmd
curl -i -b cookies.txt -X PUT "http://localhost:8000/api/v1/projects/6b01d1ae135e26f8ee7dd418" -H "Content-Type: application/json" -d '{"name":"Updated Test Project","description":"Updated project description"}'
```

`api response`:

```json
{"statusCode":200,"data":{"updatedProject":{"_id":"6b01d1ae135e26f8ee7dd418","name":"Updated Test Pr
oject","description":"Updated project description","createdBy":"6aba6cb6236f77352f55dd26","createdAt
":"2026-11-21T17:15:26.837Z","updatedAt":"2026-11-21T17:59:46.903Z","__v":0}},"message":"project suc
cessfully updated at Sat Nov 21 2026 18:59:47 GMT+0100 (West Africa Time)","success":true}
```

**test for Delete projects/:projectId**

```cmd
curl -i -b cookies.txt -X DELETE "http://localhost:8000/api/v1/projects/6b01d1ae135e26f8ee7dd418"
```

`api response`:

```json
{"statusCode":200,"data":{"deletedProject":{"_id":"6b01d1ae135e26f8ee7dd418","name":"Updated Test Pr
oject","description":"Updated project description","createdBy":"6aba6cb6236f77352f55dd26","createdAt
":"2026-11-21T17:15:26.837Z","updatedAt":"2026-11-21T17:59:46.903Z","__v":0},"deletedMembers":{"ackn
owledged":true,"deletedCount":1},"deletedNotes":{"acknowledged":true,"deletedCount":0},"deletedTasks
":{"acknowledged":true,"deletedCount":0}},"message":"project successfully deleted at Sun Nov 22 2026
 15:29:40 GMT+0100 (West Africa Time)","success":true}
```

## projectMembers Controllers

**test for Post projectmember/:projectId/members**

```cmd
curl -i -b cookies.txt -X POST "http://localhost:8000/api/v1/projects/6b01d1ae135e26f8ee7dd418/members" -H "Content-Type: application/json" -d '{"email":"member@example.com"}'
```

`api response`:

```json
{"statusCode":200,"data":{},"message":"projects member added at Sat Nov 21 2026 19:12:16 GMT+0100 (W
est Africa Time)","success":true}
```

**test for Get projects/:projectId/members**

```cmd
curl -i -b cookies.txt "http://localhost:8000/api/v1/projects/6b01d1ae135e26f8ee7dd418/members"
```

`api response`:

```json
{"statusCode":200,"data":{"projectMember":[{"user":{"avatar":{"url":"https://placehold.co/200x200","
localpath":"","_id":"6aba6cb6236f77352f55dd25"},"username":"joe ld","email":"ldjoe3998@gmail.com"},"
project":"6b01d1ae135e26f8ee7dd418","role":"admin","createdAt":"2026-11-21T17:15:27.340Z"},{"project
":"6b01d1ae135e26f8ee7dd418","user":{"avatar":{"url":"https://placehold.co/200x200","localpath":"","
_id":"6abd045f476a71ecfb81c0fc"},"username":"person two","email":"psps2@example.com"},"createdAt":"2
026-11-21T18:12:16.576Z","role":"member"}]},"message":"projects members successfully fetch at Sat No
v 21 2026 19:15:02 GMT+0100 (West Africa Time)","success":true}
```

**test for Put projects/:projectId/members**

```cmd
curl -i -b cookies.txt -X PUT "http://localhost:8000/api/v1/projects/6b01d1ae135e26f8ee7dd418/members/6abd045f476a71ecfb81c0fd" -H "Content-Type: application/json" -d '{"newRole":"project_admin"}'

|------------------------------------------------------------------------------------------------|

curl -i -b cookies.txt -X PUT "http://localhost:8000/api/v1/projects/$PROJECT_ID/members/$USER_ID" -H "Content-Type: application/json" -d '{"newRole":"project_admin"}'

```

`api response`:

```json
{"statusCode":200,"data":{"updatedMember":{"_id":"6b01df010655b49bf1de511a","project":"6b01d1ae135e2
6f8ee7dd418","user":"6abd045f476a71ecfb81c0fd","__v":0,"createdAt":"2026-11-21T18:12:16.576Z","role"
:"project_admin","updatedAt":"2026-11-22T14:16:55.781Z"}},"message":"member role updated successfull
y at Sun Nov 22 2026 15:16:56 GMT+0100 (West Africa Time)","success":true}
```

**test for Delete projects/:projectId/members**

```cmd
curl -i -b cookies.txt -X DELETE "http://localhost:8000/api/v1/projects/6b01d1ae135e26f8ee7dd418/members/6abd045f476a71ecfb81c0fd"

|------------------------------------------------------------------------------------------------|
curl -i -b cookies.txt -X DELETE "http://localhost:8000/api/v1/projects/$PROJECT_ID/members/$USER_ID"
```

`api response`:

```json
{"statusCode":200,"data":{"deletedMember":{"_id":"6b01df010655b49bf1de511a","project":"6b01d1ae135e2
6f8ee7dd418","user":"6abd045f476a71ecfb81c0fd","__v":0,"createdAt":"2026-11-21T18:12:16.576Z","role"
:"project_admin","updatedAt":"2026-11-22T14:16:55.781Z"}},"message":"members deleted successfully at
 Sun Nov 22 2026 15:25:27 GMT+0100 (West Africa Time)","success":true}
```

## Task routes

**test for Post tasks/:projectId**

```cmd
 curl -i -b cookies.txt -X POST "http://localhost:8000/api/v1/tasks/$PROJECT_ID" -H "Content-Type: application/json" -d "{\"title\":\"Test task\",\"description\":\"Testing the task API\",\"assignedTo\":\"$USER_ID\",\"status\":\"todo\"}"
```

`api response`:

```json
{"statusCode":201,"data":{"task":{"title":"Test task","description":"Testing the task API","project"
:"6b13fef09c8d4285f81f47d5","assignedBy":"6aba6cb6236f77352f55dd26","assignedTo":"6aba6cb6236f77352f
55dd26","status":"todo","_id":"6b1403dc9c8d4285f81f47da","createdAt":"2026-12-05T12:30:20.544Z","upd
atedAt":"2026-12-05T12:30:20.544Z","__v":0}},"message":"task successfully created at Sat Dec 05 2026
 13:30:20 GMT+0100 (West Africa Time)","success":true}
```

**test for GET tasks/:projectId**

```cmd
curl -i -b cookies.txt "http://localhost:8000/api/v1/tasks/$PROJECT_ID"
```

`api response`:

```json
{"statusCode":200,"data":{"task":[{"_id":"6b1403dc9c8d4285f81f47da","title":"Test task","description
":"Testing the task API","project":"6b13fef09c8d4285f81f47d5","assignedBy":"6aba6cb6236f77352f55dd26
","assignedTo":{"_id":"6aba6cb6236f77352f55dd26","avatar":{"url":"https://placehold.co/200x200","loc
alpath":"","_id":"6aba6cb6236f77352f55dd25"},"username":"joe ld","email":"ldjoe3998@gmail.com"},"sta
tus":"todo","createdAt":"2026-12-05T12:30:20.544Z","updatedAt":"2026-12-05T12:30:20.544Z","__v":0}]}
,"message":"task successfully fetched at Sat Dec 05 2026 13:43:55 GMT+0100 (West Africa Time)","succ
ess":true}
```

**test for GET tasks/:projectId/t/:taskId**

```cmd
curl -i -b cookies.txt "http://localhost:8000/api/v1/tasks/$PROJECT_ID/t/$TASK_ID"
```

`api response`:

```json
{"statusCode":200,"data":{"task":[{"_id":"6b1403dc9c8d4285f81f47da","title":"Test task","description
":"Testing the task API","project":"6b13fef09c8d4285f81f47d5","assignedBy":{"_id":"6aba6cb6236f77352
f55dd26","avatar":{"url":"https://placehold.co/200x200","localpath":"","_id":"6aba6cb6236f77352f55dd
25"},"username":"joe ld","email":"ldjoe3998@gmail.com","phoneNumber":9160070583},"assignedTo":{"_id"
:"6aba6cb6236f77352f55dd26","avatar":{"url":"https://placehold.co/200x200","localpath":"","_id":"6ab
a6cb6236f77352f55dd25"},"username":"joe ld","email":"ldjoe3998@gmail.com","phoneNumber":9160070583},
"status":"todo","createdAt":"2026-12-05T12:30:20.544Z","updatedAt":"2026-12-05T12:30:20.544Z","__v":
0,"Subtask":[],"attachments":[]}]},"message":"task details successfully fetched at Sat Dec 05 2026 1
3:48:11 GMT+0100 (West Africa Time)","success":true}
```

**test for PUT tasks/:projectId/t/:taskId**

```cmd
curl -i -b cookies.txt -X PUT "http://localhost:8000/api/v1/tasks/$PROJECT_ID/t/$TASK_ID" -H "Content-Type: application/json" -d '{"title":"Updated test task","description":"Testing task updates","status":"in_progress"}'
```

`api response`:

```json
{"statusCode":200,"data":{"task":{"_id":"6b1403dc9c8d4285f81f47da","title":"Updated test task","desc
ription":"Testing task updates","project":"6b13fef09c8d4285f81f47d5","assignedBy":"6aba6cb6236f77352
f55dd26","assignedTo":"6aba6cb6236f77352f55dd26","status":"in_progress","createdAt":"2026-12-05T12:3
0:20.544Z","updatedAt":"2026-12-05T12:51:39.120Z","__v":0}},"message":"task successfully updated at
Sat Dec 05 2026 13:51:39 GMT+0100 (West Africa Time)","success":true}
```

**test for PATCH tasks/:projectId/t/:taskId/status**

```cmd
curl -i -b cookies.txt -X PATCH "http://localhost:8000/api/v1/tasks/$PROJECT_ID/t/$TASK_ID/status" -H "Content-Type: application/json" -d '{"status":"done"}'

```

`api response`:

```json
{"statusCode":200,"data":{"task":{"_id":"6b1403dc9c8d4285f81f47da","title":"Updated test task","desc
ription":"Testing task updates","project":"6b13fef09c8d4285f81f47d5","assignedBy":"6aba6cb6236f77352
f55dd26","assignedTo":"6aba6cb6236f77352f55dd26","status":"done","createdAt":"2026-12-05T12:30:20.54
4Z","updatedAt":"2026-12-05T12:55:35.398Z","__v":0}},"message":"task status successfully updated at
Sat Dec 05 2026 13:55:35 GMT+0100 (West Africa Time)","success":true}
```

**test for DELETE tasks/:projectId/t/:taskId**

```cmd
curl -i -b cookies.txt -X DELETE "http://localhost:8000/api/v1/tasks/$PROJECT_ID/t/$TASK_ID"
'
```

`api response`:

```json
{
  "statusCode": 200,
  "data": {
    "deletionResult": {
      "task": {
        "_id": "6b1403dc9c8d4285f81f47da",
        "title": "Updated test task",
        "description": "Testing task updates",
        "project": "6b13fef09c8d4285f81f47d5",
        "assignedBy": "6aba6cb6236f77352f55dd26",
        "assignedTo": "6aba6cb6236f77352f55dd26",
        "status": "done",
        "createdAt": "2026-12-05T12:30:20.544Z",
        "updatedAt": "2026-12-05T12:55:35.398Z",
        "__v": 0
      },
      "subTasks": { "acknowledged": true, "deletedCount": 0 }
    },
    "fileCleanup": { "total": 0, "deleted": 0, "failed": 0, "failures": [] }
  },
  "message": "task successfully deleted at Sat Dec 05 2026 13:58:28 GMT+0100 (West Africa Time)",
  "success": true
}
```

## Subtask routes

**test for Post subtasks/:projectId/t/:taskId/subtask**

```cmd
curl -i -b cookies.txt -X POST "http://localhost:8000/api/v1/subtasks/$PROJECT_ID/t/$TASK_ID/subtasks" -H "Content-Type: application/json" -d '{"title":"Implement authentication middleware"}'
```

`api response`:

```json
{"statusCode":201,"data":{"subTask":{"title":"Implement authentication middleware","task":"6b142a888
0ab59996390e10b","isCompleted":false,"createdBy":"6aba6cb6236f77352f55dd26","_id":"6b143060e81c807a7
d2ebab5","createdAt":"2026-12-05T15:40:16.840Z","updatedAt":"2026-12-05T15:40:16.840Z","__v":0}},"me
ssage":"Subtask created successfully","success":true}
```

**test for GET subtasks/:projectId/t/:taskId**

```cmd
curl -i -b cookies.txt "http://localhost:8000/api/v1/subtasks/$PROJECT_ID/t/$TASK_ID"
```

`api response`:

```json
{"statusCode":200,"data":{"subTasks":[{"_id":"6b143060e81c807a7d2ebab5","title":"Implement authentic
ation middleware","task":"6b142a8880ab59996390e10b","isCompleted":false,"createdBy":{"_id":"6aba6cb6
236f77352f55dd26","avatar":{"url":"https://placehold.co/200x200","localpath":"","_id":"6aba6cb6236f7
7352f55dd25"},"username":"joe ld","email":"ldjoe3998@gmail.com"},"createdAt":"2026-12-05T15:40:16.84
0Z","updatedAt":"2026-12-05T15:40:16.840Z","__v":0}]},"message":"Subtasks retrieved successfully","s
uccess":true}
```

**test for GET subtasks/:projectId/t/:taskId/st/:subTaskId**

```cmd
curl -i -b cookies.txt "http://localhost:8000/api/v1/subtasks/$PROJECT_ID/t/$TASK_ID/st/$SUBTASK_ID"
```

`api response`:

```json
{"statusCode":200,"data":{"subTask":[{"_id":"6b143060e81c807a7d2ebab5","title":"Implement authentica
tion middleware","task":{"_id":"6b142a8880ab59996390e10b","title":"Test task","description":"Testing
 the task API","project":"6b13fef09c8d4285f81f47d5","assignedBy":{"_id":"6aba6cb6236f77352f55dd26","
avatar":{"url":"https://placehold.co/200x200","localpath":"","_id":"6aba6cb6236f77352f55dd25"},"user
name":"joe ld","email":"ldjoe3998@gmail.com"},"assignedTo":{"_id":"6aba6cb6236f77352f55dd26","avatar
":{"url":"https://placehold.co/200x200","localpath":"","_id":"6aba6cb6236f77352f55dd25"},"username":
"joe ld","email":"ldjoe3998@gmail.com"},"status":"todo","createdAt":"2026-12-05T15:15:20.577Z","upda
tedAt":"2026-12-05T15:15:20.577Z","__v":0},"isCompleted":false,"createdBy":{"_id":"6aba6cb6236f77352
f55dd26","avatar":{"url":"https://placehold.co/200x200","localpath":"","_id":"6aba6cb6236f77352f55dd
25"},"username":"joe ld","email":"ldjoe3998@gmail.com"},"createdAt":"2026-12-05T15:40:16.840Z","upda
tedAt":"2026-12-05T15:40:16.840Z","__v":0}]},"message":"Subtask retrieved successfully","success":true}
```

**test for PUT subtasks/:projectId/t/:taskId/st/:subTaskId**

```cmd
curl -i -b cookies.txt -X PUT "http://localhost:8000/api/v1/subtasks/$PROJECT_ID/t/$TASK_ID/st/$SUBTASK_ID" -H "Content-Type: application/json" -d '{"title":"Complete authentication middleware","isCompleted":true}'
```

`api response`:

```json
{"statusCode":200,"data":{"subTask":{"_id":"6b143060e81c807a7d2ebab5","title":"Complete authenticati
on middleware","task":"6b142a8880ab59996390e10b","isCompleted":true,"createdBy":"6aba6cb6236f77352f5
5dd26","createdAt":"2026-12-05T15:40:16.840Z","updatedAt":"2026-12-05T15:59:41.658Z","__v":0}},"mess
age":"Subtask updated successfully","success":true}
```

**test for DELETE subtasks/:projectId/t/:taskId/st/:subTaskId**

```cmd
curl -i -b cookies.txt -X DELETE "http://localhost:8000/api/v1/subtasks/$PROJECT_ID/t/$TASK_ID/st/$SUBTASK_ID"
```

`api response`:

```json
{"statusCode":200,"data":{"subTask":{"_id":"6b143060e81c807a7d2ebab5","title":"Complete authenticati
on middleware","task":"6b142a8880ab59996390e10b","isCompleted":true,"createdBy":"6aba6cb6236f77352f5
5dd26","createdAt":"2026-12-05T15:40:16.840Z","updatedAt":"2026-12-05T15:59:41.658Z","__v":0}},"mess
age":"Subtask deleted successfully","success":true}
```

## Attachment routes

**test for Post attachment/:projectId/t/:taskId/attachments**

```cmd
curl -i -b cookies.txt -X POST "http://localhost:8000/api/v1/attachments/$PROJECT_ID/t/$TASK_ID/attachments" -F "attachment=@C:\Users\USER\Pictures\Camera Roll\4k-Elon-Musk-Background-For-PC.jpg" -F "attachment=@C:\Users\USER\Pictures\Camera Roll\compusConnet.html"
```

`api response`:

```json
{"statusCode":201,"data":{"attachments":[{"taskId":"6b14778748b703aadebf8ee1","projectId":"6b13fef09
c8d4285f81f47d5","uploadedBy":"6aba6cb6236f77352f55dd26","storageKey":"1796503561650-4k-Elon-Musk-Ba
ckground-For-PC.jpg","originalName":"4k-Elon-Musk-Background-For-PC.jpg","storagePath":"C:\\nodeJs f
oundation (backend edition)\\projectManager\\public\\images\\1796503561650-4k-Elon-Musk-Background-F
or-PC.jpg","mimeType":"image/jpeg","size":24183,"_id":"6b14780a48b703aadebf8ee3","__v":0,"createdAt"
:"2026-12-05T20:46:02.056Z","updatedAt":"2026-12-05T20:46:02.056Z"},{"taskId":"6b14778748b703aadebf8
ee1","projectId":"6b13fef09c8d4285f81f47d5","uploadedBy":"6aba6cb6236f77352f55dd26","storageKey":"17
96503561654-compusConnet.html","originalName":"compusConnet.html","storagePath":"C:\\nodeJs foundati
on (backend edition)\\projectManager\\public\\images\\1796503561654-compusConnet.html","mimeType":"t
ext/html","size":403804,"_id":"6b14780a48b703aadebf8ee4","__v":0,"createdAt":"2026-12-05T20:46:02.05
7Z","updatedAt":"2026-12-05T20:46:02.057Z"}]},"message":"2 attachment(s) added successfully","succes
s":true}
```

**test for GET attachment/:projectId/t/attachments**

```cmd
curl -i -b cookies.txt "http://localhost:8000/api/v1/attachments/$PROJECT_ID/t/attachments"
```

`api response`:

```json
{"statusCode":200,"data":{"attachments":[{"_id":"6b14780a48b703aadebf8ee3","taskId":"6b14778748b703a
adebf8ee1","projectId":"6b13fef09c8d4285f81f47d5","uploadedBy":{"_id":"6aba6cb6236f77352f55dd26","av
atar":{"url":"https://placehold.co/200x200","localpath":"","_id":"6aba6cb6236f77352f55dd25"},"userna
me":"joe ld","email":"ldjoe3998@gmail.com"},"storageKey":"1796503561650-4k-Elon-Musk-Background-For-
PC.jpg","originalName":"4k-Elon-Musk-Background-For-PC.jpg","mimeType":"image/jpeg","size":24183,"__
v":0,"createdAt":"2026-12-05T20:46:02.056Z","updatedAt":"2026-12-05T20:46:02.056Z"},{"_id":"6b14780a
48b703aadebf8ee4","taskId":"6b14778748b703aadebf8ee1","projectId":"6b13fef09c8d4285f81f47d5","upload
edBy":{"_id":"6aba6cb6236f77352f55dd26","avatar":{"url":"https://placehold.co/200x200","localpath":"
","_id":"6aba6cb6236f77352f55dd25"},"username":"joe ld","email":"ldjoe3998@gmail.com"},"storageKey":
"1796503561654-compusConnet.html","originalName":"compusConnet.html","mimeType":"text/html","size":4
03804,"__v":0,"createdAt":"2026-12-05T20:46:02.057Z","updatedAt":"2026-12-05T20:46:02.057Z"}]},"mess
age":"Attachments retrieved successfully","success":true}
```

**test for GET attachment/:projectId/t/:taskId/attachments**

```cmd
curl -i -b cookies.txt "http://localhost:8000/api/v1/attachments/$PROJECT_ID/t/$TASK_ID/attachments"
```

`api response`:

```json
{"statusCode":200,"data":{"attachment":[{"_id":"6b14780a48b703aadebf8ee3","taskId":"6b14778748b703aa
debf8ee1","projectId":"6b13fef09c8d4285f81f47d5","uploadedBy":{"_id":"6aba6cb6236f77352f55dd26","ava
tar":{"url":"https://placehold.co/200x200","localpath":"","_id":"6aba6cb6236f77352f55dd25"},"usernam
e":"joe ld","email":"ldjoe3998@gmail.com"},"storageKey":"1796503561650-4k-Elon-Musk-Background-For-P
C.jpg","originalName":"4k-Elon-Musk-Background-For-PC.jpg","mimeType":"image/jpeg","size":24183,"__v
":0,"createdAt":"2026-12-05T20:46:02.056Z","updatedAt":"2026-12-05T20:46:02.056Z"},{"_id":"6b14780a4
8b703aadebf8ee4","taskId":"6b14778748b703aadebf8ee1","projectId":"6b13fef09c8d4285f81f47d5","uploade
dBy":{"_id":"6aba6cb6236f77352f55dd26","avatar":{"url":"https://placehold.co/200x200","localpath":""
,"_id":"6aba6cb6236f77352f55dd25"},"username":"joe ld","email":"ldjoe3998@gmail.com"},"storageKey":"
1796503561654-compusConnet.html","originalName":"compusConnet.html","mimeType":"text/html","size":40
3804,"__v":0,"createdAt":"2026-12-05T20:46:02.057Z","updatedAt":"2026-12-05T20:46:02.057Z"}]},"messa
ge":"Attachment retrieved successfully","success":true}
```

**test for GET attachment/:projectId/t/:taskId/attachments/:attachmentId**

```cmd
curl -i -b cookies.txt "http://localhost:8000/api/v1/attachments/$PROJECT_ID/t/$TASK_ID/attachments/$ATTACHMENT_ID"
```

`api response`:

```json
{"statusCode":200,"data":{"attachment":{"_id":"6b14780a48b703aadebf8ee3","taskId":{"_id":"6b14778748
b703aadebf8ee1","title":"Test task","description":"Testing the task API"},"projectId":{"_id":"6b13fe
f09c8d4285f81f47d5","name":"Test Project","description":"Testing Project Camp API routes"},"uploaded
By":{"_id":"6aba6cb6236f77352f55dd26","avatar":{"url":"https://placehold.co/200x200","localpath":"",
"_id":"6aba6cb6236f77352f55dd25"},"username":"joe ld","email":"ldjoe3998@gmail.com"},"storageKey":"1
796503561650-4k-Elon-Musk-Background-For-PC.jpg","originalName":"4k-Elon-Musk-Background-For-PC.jpg"
,"mimeType":"image/jpeg","size":24183,"__v":0,"createdAt":"2026-12-05T20:46:02.056Z","updatedAt":"20
26-12-05T20:46:02.056Z"}},"message":"Attachment retrieved successfully","success":true}
```

**test for GET attachment/:projectId/t/:taskId/attachments/:attachmentId/download**

```cmd
curl -b cookies.txt -o "C:\Users\USER\Downloads\elon.jpg" "http://localhost:8000/api/v1/attachments/$PROJECT_ID/t/$TASK_ID/attachments/$ATTACHMENT_ID/download"
```

`api response`:

```json

```

**test for DELETE attachment/:projectId/t/:taskId/attachments/:attachmentId**

```cmd
curl -i -b cookies.txt -X DELETE "http://localhost:8000/api/v1/attachments/$PROJECT_ID/t/$TASK_ID/attachments/$ATTACHMENT_ID"
```

`api response`:

```json
{"statusCode":200,"data":{"attachment":{"_id":"6b14780a48b703aadebf8ee3","taskId":"6b14778748b703aad
ebf8ee1","projectId":"6b13fef09c8d4285f81f47d5","uploadedBy":"6aba6cb6236f77352f55dd26","storageKey"
:"1796503561650-4k-Elon-Musk-Background-For-PC.jpg","originalName":"4k-Elon-Musk-Background-For-PC.j
pg","storagePath":"C:\\nodeJs foundation (backend edition)\\projectManager\\public\\images\\17965035
61650-4k-Elon-Musk-Background-For-PC.jpg","mimeType":"image/jpeg","size":24183,"__v":0,"createdAt":"
2026-12-05T20:46:02.056Z","updatedAt":"2026-12-05T20:46:02.056Z"}},"message":"Attachment deleted suc
cessfully","success":true}
```

## Note routes

**test for POST notes/:projectId**

```cmd
curl -i -b cookies.txt -X POST "http://localhost:8000/api/v1/notes/$PROJECT_ID" -H "Content-Type: application/json" -d '{"content":"This is a test note for the project."}'
```

`api response`:

```json
{"statusCode":201,"data":{"note":{"project":"6b13fef09c8d4285f81f47d5","createdBy":"6aba6cb6236f7735
2f55dd26","content":"This is a test note for the project.","_id":"6b1482c87c785c14b9a4ed43","created
At":"2026-12-05T21:31:52.876Z","updatedAt":"2026-12-05T21:31:52.876Z","__v":0}},"message":"Note crea
ted successfully","success":true}
```

**test for GET notes/:projectId**

```cmd
curl -i -b cookies.txt "http://localhost:8000/api/v1/notes/$PROJECT_ID"
```

`api response`:

```json
{"statusCode":200,"data":{"notes":[{"_id":"6b1482c87c785c14b9a4ed43","project":"6b13fef09c8d4285f81f
47d5","createdBy":{"_id":"6aba6cb6236f77352f55dd26","avatar":{"url":"https://placehold.co/200x200","
localpath":"","_id":"6aba6cb6236f77352f55dd25"},"username":"joe ld","email":"ldjoe3998@gmail.com"},"
content":"This is a test note for the project.","createdAt":"2026-12-05T21:31:52.876Z","updatedAt":"
2026-12-05T21:31:52.876Z","__v":0}]},"message":"Notes fetched successfully","success":true}
```

**test for GET notes/:projectId/n/:noteId**

```cmd
curl -i -b cookies.txt "http://localhost:8000/api/v1/notes/$PROJECT_ID/n/$NOTE_ID"
```

`api response`:

```json
{"statusCode":200,"data":{"note":[{"_id":"6b1482c87c785c14b9a4ed43","project":{"_id":"6b13fef09c8d42
85f81f47d5","name":"Test Project","description":"Testing Project Camp API routes","projectMembers":[
{"_id":"6b13fef09c8d4285f81f47d6","user":{"_id":"6aba6cb6236f77352f55dd26","avatar":{"url":"https://
placehold.co/200x200","localpath":"","_id":"6aba6cb6236f77352f55dd25"},"username":"joe ld","email":"
ldjoe3998@gmail.com"},"role":"admin"}]},"createdBy":{"_id":"6aba6cb6236f77352f55dd26","avatar":{"url
":"https://placehold.co/200x200","localpath":"","_id":"6aba6cb6236f77352f55dd25"},"username":"joe ld
","email":"ldjoe3998@gmail.com"},"content":"This is a test note for the project.","createdAt":"2026-
12-05T21:31:52.876Z","updatedAt":"2026-12-05T21:31:52.876Z","__v":0,"projects":[{"_id":"6b13fef09c8d
4285f81f47d5","name":"Test Project","description":"Testing Project Camp API routes","projectMembers"
:[{"_id":"6b13fef09c8d4285f81f47d6","user":{"_id":"6aba6cb6236f77352f55dd26","avatar":{"url":"https:
//placehold.co/200x200","localpath":"","_id":"6aba6cb6236f77352f55dd25"},"username":"joe ld","email"
:"ldjoe3998@gmail.com"},"role":"admin"}]}]}]},"message":"Note fetched successfully","success":true}
```

**test for PUT notes/:projectId/n/:noteId**

```cmd
curl -i -b cookies.txt -X PUT "http://localhost:8000/api/v1/notes/$PROJECT_ID/n/$NOTE_ID" -H "Content-Type: application/json" -d '{"content":"Updated note content."}'
```

`api response`:

```json
{"statusCode":200,"data":{"note":{"_id":"6b1482c87c785c14b9a4ed43","project":"6b13fef09c8d4285f81f47
d5","createdBy":"6aba6cb6236f77352f55dd26","content":"Updated note content.","createdAt":"2026-12-05
T21:31:52.876Z","updatedAt":"2026-12-05T21:40:46.128Z","__v":0}},"message":"Note updated successfull
y","success":true}
```

**test for DELETE notes/:projectId/n/:noteId**

```cmd
curl -i -b cookies.txt -X DELETE "http://localhost:8000/api/v1/notes/$PROJECT_ID/n/$NOTE_ID"
```

`api response`:

```json
{"statusCode":200,"data":{"note":{"_id":"6b1482c87c785c14b9a4ed43","project":"6b13fef09c8d4285f81f47
d5","createdBy":"6aba6cb6236f77352f55dd26","content":"Updated note content.","createdAt":"2026-12-05
T21:31:52.876Z","updatedAt":"2026-12-05T21:40:46.128Z","__v":0}},"message":"Note deleted successfull
y","success":true}

```

## User routes

**test for GET user/me**

```cmd
curl -i -b cookies.txt http://localhost:8000/api/v1/user/me
```

`api response`:

```json
{"statusCode":200,"data":{"userDetails":[{"_id":"6aba6cb6236f77352f55dd26","avatar":{"url":"https://
placehold.co/200x200","localpath":"","_id":"6aba6cb6236f77352f55dd25"},"username":"joe ld","email":"
ldjoe3998@gmail.com","phoneNumber":9160070583,"projectmembership":[{"_id":"6b13fef09c8d4285f81f47d6"
,"user":"6aba6cb6236f77352f55dd26","project":{"_id":"6b13fef09c8d4285f81f47d5","name":"Test Project"
,"description":"Testing Project Camp API routes","createdBy":{"_id":"6aba6cb6236f77352f55dd26","avat
ar":{"url":"https://placehold.co/200x200","localpath":"","_id":"6aba6cb6236f77352f55dd25"},"username
":"joe ld","email":"ldjoe3998@gmail.com","phoneNumber":9160070583},"createdAt":"2026-12-05T12:09:20.
542Z","updatedAt":"2026-12-05T12:09:20.542Z","__v":0,"tasks":[{"_id":"6b14778748b703aadebf8ee1","tit
le":"Test task","description":"Testing the task API","project":"6b13fef09c8d4285f81f47d5","assignedB
y":{"_id":"6aba6cb6236f77352f55dd26","avatar":{"url":"https://placehold.co/200x200","localpath":"","
_id":"6aba6cb6236f77352f55dd25"},"username":"joe ld","email":"ldjoe3998@gmail.com","phoneNumber":916
0070583},"assignedTo":{"_id":"6aba6cb6236f77352f55dd26","avatar":{"url":"https://placehold.co/200x20
0","localpath":"","_id":"6aba6cb6236f77352f55dd25"},"username":"joe ld","email":"ldjoe3998@gmail.com
","phoneNumber":9160070583},"status":"todo","createdAt":"2026-12-05T20:43:51.917Z","updatedAt":"2026
-12-05T20:43:51.917Z","__v":0}]},"role":"admin","createdAt":"2026-12-05T12:09:20.655Z","updatedAt":"
2026-12-05T12:09:20.655Z","__v":0,"projects":[{"_id":"6b13fef09c8d4285f81f47d5","name":"Test Project
","description":"Testing Project Camp API routes","createdBy":{"_id":"6aba6cb6236f77352f55dd26","ava
tar":{"url":"https://placehold.co/200x200","localpath":"","_id":"6aba6cb6236f77352f55dd25"},"usernam
e":"joe ld","email":"ldjoe3998@gmail.com","phoneNumber":9160070583},"createdAt":"2026-12-05T12:09:20
.542Z","updatedAt":"2026-12-05T12:09:20.542Z","__v":0,"tasks":[{"_id":"6b14778748b703aadebf8ee1","ti
tle":"Test task","description":"Testing the task API","project":"6b13fef09c8d4285f81f47d5","assigned
By":{"_id":"6aba6cb6236f77352f55dd26","avatar":{"url":"https://placehold.co/200x200","localpath":"",
"_id":"6aba6cb6236f77352f55dd25"},"username":"joe ld","email":"ldjoe3998@gmail.com","phoneNumber":91
60070583},"assignedTo":{"_id":"6aba6cb6236f77352f55dd26","avatar":{"url":"https://placehold.co/200x2
00","localpath":"","_id":"6aba6cb6236f77352f55dd25"},"username":"joe ld","email":"ldjoe3998@gmail.co
m","phoneNumber":9160070583},"status":"todo","createdAt":"2026-12-05T20:43:51.917Z","updatedAt":"202
6-12-05T20:43:51.917Z","__v":0}]}]}]}]},"message":"user profile feteched","success":true}
```

**test for GET user/:userId**

```cmd
curl -i -b cookies.txt http://localhost:8000/api/v1/user/$USER_ID
```

`api response`:

```json
{"statusCode":200,"data":{"userDetails":[{"_id":"6abcffb0bc259868bbbe1308","avatar":{"url":"https://
placehold.co/200x200","localpath":"","_id":"6abcffb0bc259868bbbe1307"},"username":"person one","emai
l":"psps@example.com","phoneNumber":9160479876,"projectmembership":[]}]},"message":"user profile fet
eched","success":true}
```

**test for PATCH user/username**

```cmd
curl -i -b cookies.txt -X PATCH http://localhost:8000/api/v1/user/username -H "Content-Type: application/json" -d '{"username":"JoePemor"}'
```

`api response`:

```json
{"statusCode":200,"data":{"username":"joepemor"},"message":"username successfully edited","success":
true}
```

**test for PATCH user/bio**

```cmd
curl -i -b cookies.txt -X PATCH http://localhost:8000/api/v1/user/bio -H "Content-Type: application/json" -d '{"bio":"Software engineering student building useful things."}'
```

`api response`:

```json
{"statusCode":200,"data":{"bio":"Software engineering student building useful things."},"message":"b
io successfully updated","success":true}
```

**test for PATCH user/age**

```cmd
curl -i -b cookies.txt -X PATCH http://localhost:8000/api/v1/user/age -H "Content-Type: application/json" -d '{"age":20}'
```

`api response`:

```json
{"statusCode":200,"data":{"age":20},"message":"age successfully updated","success":true}
```

**test for PATCH user/gender**

```cmd
curl -i -b cookies.txt -X PATCH http://localhost:8000/api/v1/user/gender -H "Content-Type: application/json" -d '{"gender":"male"}'
```

`api response`:

```json
{"statusCode":200,"data":{"gender":"male"},"message":"gender successfully updated","success":true}
```

**test for PATCH user/avatar**

```cmd
curl -i -b cookies.txt -X PATCH http://localhost:8000/api/v1/user/avatar -F "attachment=@C:\Users\USER\Pictures\Camera Roll\IMG-20251213-WA0213.jpg"
```

`api response`:

```json
{"statusCode":200,"data":{"avatar":"C:\\nodeJs foundation (backend edition)\\projectManager\\public\
\images\\1797009892956-IMG-20251213-WA0213.jpg"},"message":"Avatar uploaded successfully","success":true}
```