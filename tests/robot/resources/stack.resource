*** Settings ***
Documentation     Gemeinsame Sessions, Zugangsdaten und API-Helfer für die
...               Robot-Auth-Suite gegen den laufenden Stack.
...
...               Die Basis-URL stammt aus ``ROBOT_BASE_URL`` (Default
...               ``https://localhost:8150``), die Zugangsdaten der Seed-Nutzer
...               aus ``SEED_USER1_USERNAME``/``SEED_USER1_PASSWORD`` und
...               ``SEED_USER2_USERNAME``/``SEED_USER2_PASSWORD``. Passwörter
...               haben keinen Default im Repo; ohne sie scheitert der Test
...               mit klarer Meldung. Ohne das Gate ``CALC_RUN_ROBOT=1``
...               werden alle Tests übersprungen.
Library           Collections
Library           OperatingSystem
Library           RequestsLibrary

*** Variables ***
${DEFAULT_BASE_URL}    https://localhost:8150
${GATE_VARIABLE}       CALC_RUN_ROBOT
${GATE_VALUE}          1
${SESSION_COOKIE}      session
${CSRF_COOKIE}         csrf
${CSRF_HEADER}         X-CSRF-Token
${DEFAULT_USER_A}      robot_a
${DEFAULT_USER_B}      robot_b
${ANONYMOUS_ALIAS}     anonymous
${USER_A_ALIAS}        user_a
${USER_B_ALIAS}        user_b
${RESULT_TIMEOUT}      15 seconds
${POLL_INTERVAL}       0.5 seconds

*** Keywords ***
Require Running Stack
    [Documentation]    Überspringt den Test, wenn das Ausführungs-Gate fehlt.
    ${gate}=    Get Environment Variable    ${GATE_VARIABLE}    ${EMPTY}
    Skip If    $gate != '${GATE_VALUE}'
    ...    ${GATE_VARIABLE}=${GATE_VALUE} ist nicht gesetzt; die Auth-Suite läuft nur gegen den laufenden Stack.

Resolve Base Url
    [Documentation]    Liefert ``ROBOT_BASE_URL`` oder die Default-Basis-URL.
    ${override}=    Get Environment Variable    ROBOT_BASE_URL    ${EMPTY}
    IF    $override
        RETURN    ${override}
    END
    RETURN    ${DEFAULT_BASE_URL}

Open User Session
    [Documentation]    Öffnet eine RequestsLibrary-Session mit eigenem Cookie-Jar.
    ...    Das selbstsignierte Entwicklungszertifikat wird nicht geprüft
    ...    (``verify=False``); die InsecureRequestWarning ist stummgeschaltet.
    [Arguments]    ${alias}
    ${base_url}=    Resolve Base Url
    Create Session    ${alias}    ${base_url}    verify=${False}    disable_warnings=1

Open Anonymous Session
    [Documentation]    Test-Setup: prüft das Gate und öffnet eine cookie-freie Session.
    Require Running Stack
    Delete All Sessions
    Open User Session    ${ANONYMOUS_ALIAS}

User A Credentials
    [Documentation]    Liest Benutzername und Passwort des ersten Seed-Nutzers.
    ${username}=    Get Environment Variable    SEED_USER1_USERNAME    ${DEFAULT_USER_A}
    ${pw}=    Get Environment Variable    SEED_USER1_PASSWORD    ${EMPTY}
    IF    $pw == ''
        Fail    SEED_USER1_PASSWORD ist nicht gesetzt; ohne Seed-Passwort ist keine Anmeldung möglich.
    END
    RETURN    ${username}    ${pw}

User B Credentials
    [Documentation]    Liest Benutzername und Passwort des zweiten Seed-Nutzers.
    ${username}=    Get Environment Variable    SEED_USER2_USERNAME    ${DEFAULT_USER_B}
    ${pw}=    Get Environment Variable    SEED_USER2_PASSWORD    ${EMPTY}
    IF    $pw == ''
        Fail    SEED_USER2_PASSWORD ist nicht gesetzt; ohne Seed-Passwort ist kein Userwechsel prüfbar.
    END
    RETURN    ${username}    ${pw}

Login As
    [Documentation]    Meldet sich in der Session ``${alias}`` an und liefert die Antwort.
    [Arguments]    ${alias}    ${username}    ${pw}
    ${payload}=    Create Dictionary    username=${username}    password=${pw}
    ${response}=    POST On Session    ${alias}    /api/login    json=${payload}    expected_status=200
    RETURN    ${response}

Cookie Value
    [Documentation]    Liest einen Cookie-Wert aus der ``Set-Cookie``-Antwort oder ``''``.
    [Arguments]    ${response}    ${cookie}
    ${value}=    Evaluate    $response.cookies.get($cookie) or ''
    RETURN    ${value}

Session Cookie Of
    [Documentation]    Liefert den Wert des Session-Cookies einer Antwort.
    [Arguments]    ${response}
    ${value}=    Cookie Value    ${response}    ${SESSION_COOKIE}
    RETURN    ${value}

Csrf Token Of
    [Documentation]    Liefert das CSRF-Token einer Antwort und scheitert, wenn es fehlt.
    [Arguments]    ${response}
    ${token}=    Cookie Value    ${response}    ${CSRF_COOKIE}
    Should Not Be Empty    ${token}    Die Antwort hat kein CSRF-Cookie gesetzt.
    RETURN    ${token}

Session User Name
    [Documentation]    Fragt ``/api/session`` ab und liefert den angemeldeten Namen.
    [Arguments]    ${alias}
    ${response}=    GET On Session    ${alias}    /api/session    expected_status=200
    ${body}=    Evaluate    $response.json()
    ${name}=    Get From Dictionary    ${body}    username
    RETURN    ${name}

Logout
    [Documentation]    Meldet die Session mit CSRF-Token ab; erwartet 200 und ``{status: ok}``.
    [Arguments]    ${alias}    ${csrf}
    ${headers}=    Create Dictionary    ${CSRF_HEADER}=${csrf}
    ${response}=    POST On Session    ${alias}    /api/logout
    ...    headers=${headers}    expected_status=200
    ${body}=    Evaluate    $response.json()
    ${status}=    Get From Dictionary    ${body}    status
    Should Be Equal    ${status}    ok    Logout antwortete nicht mit status 'ok'.
    RETURN    ${response}

Response Should Be Unauthorized
    [Documentation]    Prüft Status 401 und den ErrorBody-Code ``UNAUTHORIZED`` byte-genau.
    [Arguments]    ${response}
    Should Be Equal As Integers    ${response.status_code}    401
    ${body}=    Evaluate    $response.json()
    ${error}=    Get From Dictionary    ${body}    error
    ${code}=    Get From Dictionary    ${error}    code
    Should Be Equal    ${code}    UNAUTHORIZED

Valid Calculation Payload
    [Documentation]    Liefert einen gültigen Berechnungs-Body mit frischer UUID v4.
    ${request_id}=    Evaluate    str(uuid.uuid4())    modules=uuid
    ${payload}=    Create Dictionary
    ...    requestId=${request_id}
    ...    operandA=${2}
    ...    operandB=${3}
    ...    operator=+
    RETURN    ${payload}

Submit Calculation
    [Documentation]    Sendet eine Rechnung mit CSRF-Token; erwartet 202 ohne Ergebnis
    ...    und liefert die echoed ``requestId``.
    [Arguments]    ${alias}    ${csrf}    ${operand_a}    ${operator}    ${operand_b}
    ${operand_a}=    Convert To Integer    ${operand_a}
    ${operand_b}=    Convert To Integer    ${operand_b}
    ${request_id}=    Evaluate    str(uuid.uuid4())    modules=uuid
    ${payload}=    Create Dictionary
    ...    requestId=${request_id}
    ...    operandA=${operand_a}
    ...    operandB=${operand_b}
    ...    operator=${operator}
    ${headers}=    Create Dictionary    ${CSRF_HEADER}=${csrf}
    ${response}=    POST On Session    ${alias}    /api/calculation
    ...    json=${payload}    headers=${headers}    expected_status=202
    ${body}=    Evaluate    $response.json()
    ${status}=    Get From Dictionary    ${body}    status
    Should Be Equal    ${status}    accepted
    ${echo}=    Get From Dictionary    ${body}    requestId
    Should Be Equal    ${echo}    ${request_id}
    ...    Die 202-Antwort echo't requestId '${echo}', erwartet '${request_id}'.
    RETURN    ${request_id}

Result For Request
    [Documentation]    Ein Poll-Schritt: ``/api/result`` muss die ``requestId`` tragen.
    [Arguments]    ${alias}    ${request_id}
    ${response}=    GET On Session    ${alias}    /api/result    expected_status=any
    Should Be True    ${response.status_code} in (200, 204)
    ...    Unerwarteter Status ${response.status_code} beim Ergebnis-Polling.
    IF    ${response.status_code} == 204
        Fail    Noch kein Ergebnis für ${request_id} empfangen.
    END
    ${body}=    Evaluate    $response.json()
    ${actual}=    Get From Dictionary    ${body}    requestId
    Should Be Equal    ${actual}    ${request_id}
    ...    Ergebnis trägt requestId '${actual}', erwartet '${request_id}'.
    RETURN    ${body}

Wait For Result
    [Documentation]    Pollt ``/api/result``, bis das Ergebnis zur ``requestId`` da ist.
    [Arguments]    ${alias}    ${request_id}
    ${result}=    Wait Until Keyword Succeeds    ${RESULT_TIMEOUT}    ${POLL_INTERVAL}
    ...    Result For Request    ${alias}    ${request_id}
    RETURN    ${result}

History Request Ids
    [Documentation]    Liefert die ``requestId``-Werte aller sichtbaren Historieneinträge.
    [Arguments]    ${alias}
    ${response}=    GET On Session    ${alias}    /api/history    expected_status=200
    ${body}=    Evaluate    $response.json()
    ${entries}=    Get From Dictionary    ${body}    entries
    ${ids}=    Evaluate    [entry['requestId'] for entry in $entries]
    RETURN    ${ids}
