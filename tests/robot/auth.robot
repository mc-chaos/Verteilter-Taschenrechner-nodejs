*** Settings ***
Documentation     Auth-Flüsse der WebUI-API gegen den laufenden Stack.
...
...               Geprüft werden Anmeldung, anonyme Sperre (401), Abmeldung,
...               Userwechsel und die Trennung der Historie pro Nutzer.
...               Ohne ``CALC_RUN_ROBOT=1`` werden alle Tests übersprungen;
...               Basis-URL und Zugangsdaten stammen aus der Umgebung
...               (``ROBOT_BASE_URL`` sowie ``SEED_USER1_USERNAME``/
...               ``SEED_USER1_PASSWORD`` und ``SEED_USER2_USERNAME``/
...               ``SEED_USER2_PASSWORD``).
Resource          resources/stack.resource
Test Setup        Open Anonymous Session
Test Teardown     Delete All Sessions
Test Tags         auth    robot

*** Test Cases ***
Login Funktioniert
    [Documentation]    Gültiger Seed-User erhält 200, das User-JSON und beide Cookies.
    ${username}    ${password}=    User A Credentials
    ${response}=    Login As    ${ANONYMOUS_ALIAS}    ${username}    ${password}
    Should Be Equal As Integers    ${response.status_code}    200
    ${body}=    Evaluate    $response.json()
    ${name}=    Get From Dictionary    ${body}    username
    Should Be Equal    ${name}    ${username}
    ...    Login-Body nennt '${name}', erwartet war '${username}'.
    ${session_cookie}=    Session Cookie Of    ${response}
    Should Not Be Empty    ${session_cookie}    Der Login hat kein Session-Cookie gesetzt.
    Csrf Token Of    ${response}
    ${session_name}=    Session User Name    ${ANONYMOUS_ALIAS}
    Should Be Equal    ${session_name}    ${username}
    ...    /api/session nennt '${session_name}', erwartet war '${username}'.

Ohne Anmeldung Kein Zugriff
    [Documentation]    Ohne Session antworten Session, Historie, Ergebnis und
    ...    Berechnung mit 401 und dem Code UNAUTHORIZED.
    ${history}=    GET On Session    ${ANONYMOUS_ALIAS}    /api/history    expected_status=401
    Response Should Be Unauthorized    ${history}
    ${result}=    GET On Session    ${ANONYMOUS_ALIAS}    /api/result    expected_status=401
    Response Should Be Unauthorized    ${result}
    ${session}=    GET On Session    ${ANONYMOUS_ALIAS}    /api/session    expected_status=401
    Response Should Be Unauthorized    ${session}
    ${payload}=    Valid Calculation Payload
    ${calculation}=    POST On Session    ${ANONYMOUS_ALIAS}    /api/calculation
    ...    json=${payload}    expected_status=401
    Response Should Be Unauthorized    ${calculation}

Logout Beendet Die Session
    [Documentation]    Logout mit CSRF-Token liefert 200 {status: ok}; danach ist
    ...    die alte Session ungültig (Session und Historie antworten 401).
    ${username}    ${password}=    User A Credentials
    ${login}=    Login As    ${ANONYMOUS_ALIAS}    ${username}    ${password}
    ${csrf}=    Csrf Token Of    ${login}
    Logout    ${ANONYMOUS_ALIAS}    ${csrf}
    ${session}=    GET On Session    ${ANONYMOUS_ALIAS}    /api/session    expected_status=401
    Response Should Be Unauthorized    ${session}
    ${history}=    GET On Session    ${ANONYMOUS_ALIAS}    /api/history    expected_status=401
    Response Should Be Unauthorized    ${history}

Userwechsel Nach Logout
    [Documentation]    Nach Logout meldet sich User B in derselben RequestsLibrary-
    ...    Session an: neues Session-Cookie, /api/session nennt User B, nicht User A.
    ${user_a}    ${password_a}=    User A Credentials
    ${user_b}    ${password_b}=    User B Credentials
    ${login_a}=    Login As    ${ANONYMOUS_ALIAS}    ${user_a}    ${password_a}
    ${session_a}=    Session Cookie Of    ${login_a}
    ${csrf_a}=    Csrf Token Of    ${login_a}
    Logout    ${ANONYMOUS_ALIAS}    ${csrf_a}
    ${login_b}=    Login As    ${ANONYMOUS_ALIAS}    ${user_b}    ${password_b}
    ${session_b}=    Session Cookie Of    ${login_b}
    Should Not Be Empty    ${session_b}    Der zweite Login hat kein Session-Cookie gesetzt.
    Should Not Be Equal    ${session_b}    ${session_a}
    ...    Nach dem Userwechsel muss eine neue Session gelten.
    ${name_b}=    Session User Name    ${ANONYMOUS_ALIAS}
    Should Be Equal    ${name_b}    ${user_b}
    ...    Angemeldet ist '${name_b}', erwartet war '${user_b}'.
    Should Not Be Equal    ${name_b}    ${user_a}
    ...    Nach dem Userwechsel ist noch '${user_a}' angemeldet.

History Ist Pro User Getrennt
    [Documentation]    Zwei Nutzer rechnen parallel mit eindeutiger requestId;
    ...    jede Historie enthält die eigene requestId, aber nicht die des anderen.
    ...    Der requestId-Vergleich ist entscheidend, nicht die Operanden.
    ${user_a}    ${password_a}=    User A Credentials
    ${user_b}    ${password_b}=    User B Credentials
    Open User Session    ${USER_A_ALIAS}
    Open User Session    ${USER_B_ALIAS}
    ${login_a}=    Login As    ${USER_A_ALIAS}    ${user_a}    ${password_a}
    ${login_b}=    Login As    ${USER_B_ALIAS}    ${user_b}    ${password_b}
    ${csrf_a}=    Csrf Token Of    ${login_a}
    ${csrf_b}=    Csrf Token Of    ${login_b}
    ${id_a}=    Submit Calculation    ${USER_A_ALIAS}    ${csrf_a}    ${101}    +    ${202}
    ${id_b}=    Submit Calculation    ${USER_B_ALIAS}    ${csrf_b}    ${77}    *    ${3}
    Wait For Result    ${USER_A_ALIAS}    ${id_a}
    Wait For Result    ${USER_B_ALIAS}    ${id_b}
    ${ids_a}=    History Request Ids    ${USER_A_ALIAS}
    ${ids_b}=    History Request Ids    ${USER_B_ALIAS}
    Should Contain    ${ids_a}    ${id_a}
    Should Not Contain    ${ids_a}    ${id_b}
    Should Contain    ${ids_b}    ${id_b}
    Should Not Contain    ${ids_b}    ${id_a}
